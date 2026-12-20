"""Autonomous Contact Finder Agent (Multi-Contact: Founders, HR & Recruiting).

Pipeline:
  1. Resolve company domain (extract from non-board job_link, or search via DDGS).
  2. Search DuckDuckGo (`ddgs`) for Founders / Co-Founders / CEO and HR / Recruiter /
     Talent Acquisition contacts.
  3. Scrape company `/about`, `/team`, and `/contact` pages (httpx + Firecrawl fallback)
     for directly published emails and leadership/recruiting names.
  4. Pass collected snippets to the LLM to extract up to 5 high-signal contacts
     categorized as ``founder``, ``hr``, ``recruiter``, or ``general``.
  5. Validate email domains via DNS MX record lookup (``dnspython``).
  6. Cache all discovered contacts in ``company_contacts`` (multiple rows per company).
"""

import asyncio
import re
from urllib.parse import urlparse

import dns.resolver
import httpx
from bs4 import BeautifulSoup
from ddgs import DDGS
from ddgs.exceptions import DDGSException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ai.providers.base import BaseLLM
from ai.schemas import ContactDiscoveryResult, ContactInfo
from config.settings import settings
from database.models.company_contact import CompanyContact
from utils.logging_config import get_feature_logger

logger = get_feature_logger("ai")

_EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")

_JOB_BOARDS = {
    "linkedin.com",
    "wellfound.com",
    "naukri.com",
    "remoteok.com",
    "remoteok.io",
    "indeed.com",
    "glassdoor.com",
    "lever.co",
    "greenhouse.io",
    "ashbyhq.com",
    "workday.com",
    "jobs.lever.co",
}

_PLACEHOLDER_DOMAINS = {
    "example.com",
    "example.org",
    "example.net",
    "test.com",
    "localhost",
    "127.0.0.1",
}

_NON_COMPANY_DOMAINS = (
    _JOB_BOARDS
    | _PLACEHOLDER_DOMAINS
    | {
        "facebook.com",
        "twitter.com",
        "x.com",
        "instagram.com",
        "youtube.com",
        "crunchbase.com",
        "wikipedia.org",
        "github.com",
        "bloomberg.com",
        "forbes.com",
        "techcrunch.com",
        "pitchbook.com",
    }
)

_SCRAPE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml",
}


# ---------------------------------------------------------------------------
# DuckDuckGo Search helpers (via ddgs)
# ---------------------------------------------------------------------------


async def _ddg_search_results(query: str, max_results: int = 6) -> list[dict]:
    """Run a DuckDuckGo text search using ``ddgs`` in a worker thread."""
    try:

        def _run() -> list[dict]:
            with DDGS() as ddgs:
                return list(ddgs.text(query, max_results=max_results) or [])

        res = await asyncio.to_thread(_run)
        logger.info(
            "[ContactFinder] DDGS query=%r -> %d result(s)",
            query,
            len(res),
        )
        return res
    except DDGSException as exc:
        if "no results found" in str(exc).lower():
            logger.info("[ContactFinder] DDGS query=%r -> 0 result(s)", query)
        else:
            logger.warning(
                "[ContactFinder] DuckDuckGo search failed for query %r: %s",
                query,
                exc,
            )
        return []
    except Exception as exc:
        logger.warning(
            "[ContactFinder] DuckDuckGo search failed for query %r: %s",
            query,
            exc,
            exc_info=True,
        )
        return []


async def _ddg_search(query: str, max_snippets: int = 8) -> list[str]:
    """Run a DuckDuckGo search and return plain-text result snippets + emails."""
    results = await _ddg_search_results(query, max_results=max_snippets)
    snippets: list[str] = []
    raw_emails: list[str] = []

    for item in results:
        title = (item.get("title") or "").strip()
        body = (item.get("body") or "").strip()
        href = (item.get("href") or "").strip()
        combined = " — ".join(p for p in (title, body) if p)
        if href:
            combined = f"{combined} ({href})" if combined else href
        if combined:
            snippets.append(combined)
            raw_emails.extend(_EMAIL_RE.findall(combined))

    deduped_emails = list(dict.fromkeys(raw_emails))[:4]
    return snippets[:max_snippets] + deduped_emails


# ---------------------------------------------------------------------------
# Domain helpers
# ---------------------------------------------------------------------------


def _is_non_company_host(host: str) -> bool:
    return any(skip in host for skip in _NON_COMPANY_DOMAINS)


def _extract_domain(job_link: str, company_name: str) -> str | None:
    """Return the root domain from the job link or infer it from company name."""
    if job_link:
        parsed = urlparse(job_link)
        host = (parsed.netloc or "").lower().removeprefix("www.")
        if host and not _is_non_company_host(host):
            return host

    slug = re.sub(r"[^a-z0-9]", "", company_name.lower())
    if slug:
        return f"{slug}.com"
    return None


async def _resolve_company_domain(company_name: str, job_link: str = "") -> str | None:
    """Resolve the company's real website domain via job_link or DDGS lookup."""
    if job_link:
        parsed = urlparse(job_link)
        host = (parsed.netloc or "").lower().removeprefix("www.")
        if host and not _is_non_company_host(host):
            return host

    if not company_name.strip():
        return None

    results = await _ddg_search_results(
        f'"{company_name}" official website', max_results=5
    )
    for item in results:
        href = (item.get("href") or "").strip()
        if not href:
            continue
        host = (urlparse(href).netloc or "").lower().removeprefix("www.")
        if host and not _is_non_company_host(host):
            return host

    return _extract_domain(job_link, company_name)


# ---------------------------------------------------------------------------
# Company website scraping (httpx + Firecrawl fallback)
# ---------------------------------------------------------------------------


def _extract_site_snippets(text: str, source_url: str) -> list[str]:
    """Extract emails and compact text snippets from a company page."""
    snippets: list[str] = []
    emails = list(dict.fromkeys(_EMAIL_RE.findall(text)))
    # Filter out obvious asset/image false positives
    clean_emails = [
        e
        for e in emails
        if not e.lower().endswith((".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif"))
    ]
    if clean_emails:
        snippets.append(f"Emails on {source_url}: {', '.join(clean_emails[:8])}")

    compact = " ".join(text.split())
    if compact:
        snippets.append(f"Page {source_url}: {compact[:1200]}")
    return snippets


async def _scrape_company_pages(domain: str) -> list[str]:
    """Scrape company /about, /team, and /contact pages via httpx with Firecrawl fallback."""
    if not domain:
        return []

    candidate_urls = [
        f"https://{domain}/team",
        f"https://{domain}/about",
        f"https://{domain}/contact",
    ]
    snippets: list[str] = []

    async with httpx.AsyncClient(
        timeout=8, follow_redirects=True, headers=_SCRAPE_HEADERS, trust_env=False
    ) as client:
        for url in candidate_urls:
            try:
                resp = await client.get(url)
                logger.info(
                    "[ContactFinder] httpx GET %s -> HTTP %s (%d bytes)",
                    url,
                    resp.status_code,
                    len(resp.text or ""),
                )
                if resp.status_code == 200 and resp.text:
                    soup = BeautifulSoup(resp.text, "html.parser")
                    for tag in soup(["script", "style", "noscript"]):
                        tag.decompose()
                    text = soup.get_text(" ", strip=True)
                    extracted = _extract_site_snippets(text, url)
                    snippets.extend(extracted)
                    if len(snippets) >= 4:
                        return snippets
            except Exception as exc:
                logger.info("[ContactFinder] httpx GET %s failed: %s", url, exc)
                continue

    # Firecrawl fallback if httpx found nothing and API key is configured
    api_key = (settings.firecrawl_api_key or "").strip()
    if not snippets and api_key and not api_key.startswith("<"):
        logger.info(
            "[ContactFinder] httpx yielded 0 snippets for %s; trying Firecrawl fallback",
            domain,
        )
        try:
            from firecrawl import V1FirecrawlApp

            app = V1FirecrawlApp(api_key=api_key)
            for url in candidate_urls[:2]:
                try:
                    res = await asyncio.to_thread(
                        app.scrape_url, url, formats=["markdown"]
                    )
                    markdown = getattr(res, "markdown", None) or (
                        res.get("markdown") if isinstance(res, dict) else None
                    )
                    logger.info(
                        "[ContactFinder] Firecrawl %s -> %d chars markdown",
                        url,
                        len(markdown or ""),
                    )
                    if markdown:
                        snippets.extend(_extract_site_snippets(markdown, url))
                        if len(snippets) >= 2:
                            break
                except Exception as exc:
                    logger.warning(
                        "[ContactFinder] Firecrawl scrape failed for %s: %s",
                        url,
                        exc,
                    )
                    continue
        except Exception as exc:
            logger.warning(
                "[ContactFinder] Firecrawl fallback init failed for %s: %s",
                domain,
                exc,
            )

    return snippets


# ---------------------------------------------------------------------------
# DNS MX validation
# ---------------------------------------------------------------------------


async def _mx_valid(domain: str) -> bool:
    """Return True if the domain has at least one DNS MX record (async-safe)."""
    if not domain or _is_non_company_host(domain.lower()):
        return False
    try:

        def _resolve_mx() -> bool:
            answers = dns.resolver.resolve(domain, "MX", lifetime=5.0)
            return len(answers) > 0

        return await asyncio.to_thread(_resolve_mx)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# LLM-based multi-contact extraction prompt
# ---------------------------------------------------------------------------

_CONTACT_EXTRACTION_SYSTEM = (
    "You are an expert at discovering professional contact information for job outreach. "
    "Given a company name, resolved domain, and web/site snippets, extract up to 5 "
    "high-signal contacts across TWO groups:\n"
    "1. Founders / Leadership (Founder, Co-Founder, CEO, CTO, VP Engineering) -> category='founder'\n"
    "2. HR / Recruiting Team (Recruiter, Technical Recruiter, Talent Acquisition, HR, People Ops) -> category='hr' or 'recruiter'\n\n"
    "Rules:\n"
    "- If an email address is directly visible in the snippets for a person or team, use it "
    "and set email_source='company_site' or 'web_search' with higher confidence (0.75-0.95).\n"
    "- If you know a real person's full name from the snippets and the company domain is valid, "
    "derive a plausible corporate email (firstname@domain or firstname.lastname@domain) and set "
    "email_source='pattern_derived' with moderate confidence (0.45-0.65).\n"
    "- Never invent people's names. Only include contacts whose name or email appears in the snippets.\n"
    "- Return ONLY structured JSON matching the schema — no prose."
)


async def _extract_contacts_with_llm(
    llm: BaseLLM,
    company: str,
    domain: str | None,
    snippets: list[str],
) -> ContactDiscoveryResult:
    """Ask the LLM to synthesize multiple Founder & HR/Recruiter contacts."""
    from langchain_core.messages import HumanMessage, SystemMessage

    context_block = (
        "\n".join(f"- {s}" for s in snippets) if snippets else "(no results found)"
    )
    domain_hint = f" (domain: {domain})" if domain else ""

    messages = [
        SystemMessage(content=_CONTACT_EXTRACTION_SYSTEM),
        HumanMessage(
            content=(
                f"Company: {company}{domain_hint}\n\n"
                f"Search & Website Snippets:\n{context_block}\n\n"
                "Extract up to 5 Founder and HR/Recruiting contacts for outreach."
            )
        ),
    ]

    result: ContactDiscoveryResult = await llm.invoke(
        messages=messages, output_schema=ContactDiscoveryResult
    )
    return result


# ---------------------------------------------------------------------------
# Repository helpers
# ---------------------------------------------------------------------------


def _company_key(name: str) -> str:
    """Normalize company name to a stable lookup key."""
    return re.sub(r"[^a-z0-9]", "", name.lower())


async def _get_cached_contacts(db: AsyncSession, key: str) -> list[CompanyContact]:
    """Return all cached contacts for a company ordered by primary & confidence."""
    result = await db.execute(
        select(CompanyContact)
        .where(CompanyContact.company_key == key)
        .order_by(CompanyContact.is_primary.desc(), CompanyContact.confidence.desc())
    )
    return list(result.scalars().all())


async def _get_cached_contact(db: AsyncSession, key: str) -> CompanyContact | None:
    """Return the top cached contact for a company (backward-compatible helper)."""
    contacts = await _get_cached_contacts(db, key)
    return contacts[0] if contacts else None


async def _upsert_contact(
    db: AsyncSession,
    company_name: str,
    domain: str | None,
    info: ContactInfo,
    verification_status: str = "unverified",
    is_primary: bool = True,
) -> CompanyContact:
    """Insert or update a single CompanyContact row."""
    key = _company_key(company_name)
    existing: CompanyContact | None = None

    if info.email:
        res = await db.execute(
            select(CompanyContact).where(
                CompanyContact.company_key == key,
                CompanyContact.contact_email == info.email,
            )
        )
        existing = res.scalar_one_or_none()
    else:
        existing_list = await _get_cached_contacts(db, key)
        for item in existing_list:
            if item.contact_name == info.name and item.contact_role == info.role:
                existing = item
                break

    if existing:
        existing.domain = domain
        existing.contact_name = info.name
        existing.contact_role = info.role
        existing.contact_email = info.email
        existing.linkedin_url = info.linkedin_url
        existing.category = info.category
        existing.source = info.email_source
        existing.verification_status = verification_status
        existing.is_primary = is_primary
        existing.confidence = info.confidence
        await db.commit()
        await db.refresh(existing)
        return existing

    record = CompanyContact(
        company_key=key,
        company_name=company_name,
        domain=domain,
        contact_name=info.name,
        contact_role=info.role,
        contact_email=info.email,
        linkedin_url=info.linkedin_url,
        category=info.category,
        source=info.email_source,
        verification_status=verification_status,
        is_primary=is_primary,
        confidence=info.confidence,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


async def _upsert_contacts(
    db: AsyncSession,
    company_name: str,
    domain: str | None,
    items: list[tuple[ContactInfo, str]],
) -> list[CompanyContact]:
    """Persist multiple discovered contacts for a company, marking the best as primary."""
    if not items:
        return []

    # Sort by (has_email, confidence) descending so primary is the highest quality contact
    sorted_items = sorted(
        items,
        key=lambda pair: (bool(pair[0].email), pair[0].confidence),
        reverse=True,
    )

    saved: list[CompanyContact] = []
    seen_keys: set[tuple[str | None, str | None]] = set()
    for idx, (info, verification_status) in enumerate(sorted_items):
        dedupe_key = (
            info.email.lower() if info.email else None,
            info.name.lower() if info.name else None,
        )
        if dedupe_key in seen_keys:
            continue
        seen_keys.add(dedupe_key)

        record = await _upsert_contact(
            db=db,
            company_name=company_name,
            domain=domain,
            info=info,
            verification_status=verification_status,
            is_primary=(idx == 0),
        )
        saved.append(record)
    return saved


# ---------------------------------------------------------------------------
# Public agent interface
# ---------------------------------------------------------------------------


class ContactFinderAgent:
    """Autonomous agent that discovers Founder & HR/Recruiter contacts for a company."""

    def __init__(self, llm: BaseLLM):
        self.llm = llm

    async def find_all(
        self,
        db: AsyncSession,
        company: str,
        job_link: str = "",
        job_title: str = "",
        force_refresh: bool = False,
    ) -> list[CompanyContact]:
        """Find and cache Founder & HR/Recruiting contacts for the given company."""
        key = _company_key(company)
        if not key:
            return []

        if not force_refresh:
            cached = await _get_cached_contacts(db, key)
            if cached and any(c.contact_email for c in cached):
                logger.info(
                    "Contact cache hit for company '%s' (%d contacts)",
                    company,
                    len(cached),
                )
                return cached

        logger.info(
            "[ContactFinder] START company=%r job_link=%r force_refresh=%s",
            company,
            job_link,
            force_refresh,
        )

        # 1. Resolve domain
        domain = await _resolve_company_domain(company, job_link)
        logger.info("[ContactFinder] Resolved domain for %r -> %r", company, domain)

        # 2. Gather snippets in parallel: DDGS (Founders + HR/Recruiters) + Company Site
        q_founders = (
            f'site:linkedin.com/in "{company}" '
            '("founder" OR "co-founder" OR "CEO" OR "CTO")'
        )
        q_recruiting = (
            f'site:linkedin.com/in "{company}" '
            '("recruiter" OR "talent acquisition" OR "HR" OR "people ops" OR "hiring")'
        )
        tasks = [
            _ddg_search(q_founders, max_snippets=5),
            _ddg_search(q_recruiting, max_snippets=5),
        ]
        if domain:
            q_emails = (
                f'"{company}" "@{domain}" (careers OR hiring OR jobs OR founder OR hr)'
            )
            tasks.append(_ddg_search(q_emails, max_snippets=4))
            tasks.append(_scrape_company_pages(domain))

        gathered = await asyncio.gather(*tasks, return_exceptions=True)
        snippets: list[str] = []
        for idx, chunk in enumerate(gathered):
            if isinstance(chunk, Exception):
                logger.warning(
                    "[ContactFinder] Task %d raised exception for %r: %s",
                    idx,
                    company,
                    chunk,
                )
            elif isinstance(chunk, list):
                snippets.extend(chunk)

        logger.info(
            "[ContactFinder] Collected %d snippet(s) for %r (sample=%r)",
            len(snippets),
            company,
            snippets[:2],
        )

        # 3. Ask LLM to extract structured multi-contact list
        try:
            discovery = await _extract_contacts_with_llm(
                self.llm, company, domain, snippets
            )
            logger.info(
                "[ContactFinder] LLM extracted %d contact(s) for %r (domain=%r): %s",
                len(discovery.contacts),
                company,
                discovery.company_domain,
                [
                    (c.name, c.role, c.email, c.category, c.confidence)
                    for c in discovery.contacts
                ],
            )
        except Exception as exc:
            logger.warning(
                "[ContactFinder] LLM contact extraction failed for %r: %s",
                company,
                exc,
                exc_info=True,
            )
            return []

        resolved_domain = discovery.company_domain or domain
        raw_contacts = [c for c in discovery.contacts if c.name or c.email][:5]
        if not raw_contacts:
            logger.info("Contact Finder: no credible contacts found for '%s'", company)
            return []

        # 4. Validate unique email domains via DNS MX lookup
        email_domains = {
            c.email.split("@")[-1].lower()
            for c in raw_contacts
            if c.email and "@" in c.email
        }
        mx_results: dict[str, bool] = {}
        if email_domains:
            checks = await asyncio.gather(
                *(_mx_valid(d) for d in email_domains), return_exceptions=True
            )
            for dom, ok in zip(email_domains, checks):
                mx_ok = bool(ok) if not isinstance(ok, Exception) else False
                mx_results[dom] = mx_ok
                logger.info(
                    "[ContactFinder] MX check for %r -> %s",
                    dom,
                    "VALID" if mx_ok else f"FAILED ({ok})",
                )

        validated_items: list[tuple[ContactInfo, str]] = []
        for c in raw_contacts:
            verification_status = "unverified"
            updated = c
            if c.email and "@" in c.email:
                edom = c.email.split("@")[-1].lower()
                if mx_results.get(edom):
                    verification_status = "verified_mx"
                else:
                    logger.info(
                        "MX check failed for email domain '%s' — clearing email",
                        edom,
                    )
                    updated = ContactInfo(
                        name=c.name,
                        role=c.role,
                        email=None,
                        linkedin_url=c.linkedin_url,
                        category=c.category,
                        email_source=c.email_source,
                        confidence=max(0.0, c.confidence - 0.3),
                    )
            validated_items.append((updated, verification_status))

        records = await _upsert_contacts(db, company, resolved_domain, validated_items)
        logger.info(
            "Contact Finder persisted %d contact(s) for '%s'",
            len(records),
            company,
        )
        return [r for r in records if r.contact_email or r.contact_name]

    async def find(
        self,
        db: AsyncSession,
        company: str,
        job_link: str = "",
        job_title: str = "",
    ) -> CompanyContact | None:
        """Backward-compatible wrapper returning the top discovered contact."""
        contacts = await self.find_all(
            db=db, company=company, job_link=job_link, job_title=job_title
        )
        return contacts[0] if contacts else None
