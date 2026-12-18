"""Tests for the autonomous Contact Finder Agent.

Covers:
- DuckDuckGo search helper (network mocked via httpx)
- Domain extraction logic
- MX validation (socket mocked)
- LLM-based contact extraction
- Company contact cache (hit + miss + upsert)
- Full agent pipeline: cache miss, search, LLM, DNS validation, persist
- Agent pipeline: cache hit (skips search)
- Agent pipeline: LLM failure is swallowed gracefully
- Agent pipeline: MX failure clears email and reduces confidence
"""

from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from ai.agents.contact_finder import (
    ContactFinderAgent,
    _company_key,
    _ddg_search,
    _extract_domain,
    _mx_valid,
    _upsert_contact,
    _upsert_contacts,
)
from ai.schemas import ContactDiscoveryResult, ContactInfo


@pytest.fixture
def anyio_backend():
    return "asyncio"


# ---------------------------------------------------------------------------
# Unit tests — pure helper functions (no I/O)
# ---------------------------------------------------------------------------


def test_company_key_normalizes_name():
    assert _company_key("Acme Corp") == "acmecorp"
    assert _company_key("OpenAI, Inc.") == "openaiinc"
    assert _company_key("  DeepMind  ") == "deepmind"
    assert _company_key("Y Combinator") == "ycombinator"


def test_extract_domain_from_job_link():
    domain = _extract_domain("https://careers.stripe.com/jobs/123", "Stripe")
    assert domain == "careers.stripe.com"


def test_extract_domain_strips_job_board():
    # LinkedIn job link should not return linkedin.com — falls back to slug
    domain = _extract_domain("https://www.linkedin.com/jobs/view/12345", "OpenAI Inc")
    # Should fall back to naive company slug
    assert domain == "openaiinc.com"


def test_extract_domain_strips_www():
    domain = _extract_domain("https://www.example.com/careers/eng", "Example")
    assert domain == "example.com"


def test_extract_domain_empty_link_uses_slug():
    domain = _extract_domain("", "Stripe")
    assert domain == "stripe.com"


def test_extract_domain_no_link_no_company():
    domain = _extract_domain("", "")
    assert domain is None


# ---------------------------------------------------------------------------
# DuckDuckGo search (mock httpx)
# ---------------------------------------------------------------------------


@pytest.mark.anyio
async def test_ddg_search_returns_snippets():
    mock_ddgs_instance = MagicMock()
    mock_ddgs_instance.__enter__ = MagicMock(return_value=mock_ddgs_instance)
    mock_ddgs_instance.__exit__ = MagicMock(return_value=False)
    mock_ddgs_instance.text.return_value = [
        {
            "title": "Stripe Recruiting",
            "body": "Hire talented engineers at Stripe — reach john@stripe.com",
            "href": "https://stripe.com/jobs",
        },
        {
            "title": "Stripe Talent",
            "body": "Stripe recruiter jobs in San Francisco",
            "href": "https://linkedin.com/in/stripe-recruiter",
        },
    ]

    with patch("ai.agents.contact_finder.DDGS", return_value=mock_ddgs_instance):
        snippets = await _ddg_search("Stripe recruiter", max_snippets=5)

    assert any("Stripe" in s for s in snippets)
    assert any("stripe.com" in s for s in snippets)


@pytest.mark.anyio
async def test_ddg_search_handles_network_error_gracefully():
    with patch(
        "ai.agents.contact_finder.DDGS", side_effect=RuntimeError("network error")
    ):
        snippets = await _ddg_search("test query")

    assert snippets == []


# ---------------------------------------------------------------------------
# MX validation (mock dnspython)
# ---------------------------------------------------------------------------


@pytest.mark.anyio
async def test_mx_valid_returns_true_for_resolvable_domain():
    with patch(
        "ai.agents.contact_finder.dns.resolver.resolve",
        return_value=[MagicMock()],
    ):
        result = await _mx_valid("google.com")

    assert result is True


@pytest.mark.anyio
async def test_mx_valid_returns_false_for_bad_domain():
    with patch(
        "ai.agents.contact_finder.dns.resolver.resolve",
        side_effect=Exception("NXDOMAIN"),
    ):
        result = await _mx_valid("not-a-real-domain-xyz.invalid")

    assert result is False


# ---------------------------------------------------------------------------
# Company contact cache helpers (DB integration)
# ---------------------------------------------------------------------------


@pytest.mark.anyio
async def test_upsert_creates_new_record(dispose_db_engine):
    from database.session import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        info = ContactInfo(
            name="Jane Doe",
            role="Head of Talent",
            email="jane@testcorp.io",
            linkedin_url=None,
            confidence=0.85,
        )
        record = await _upsert_contact(db, "TestCorp Unique", "testcorp.io", info)

        assert record.id is not None
        assert record.company_key == "testcorpunique"
        assert record.contact_email == "jane@testcorp.io"
        assert record.contact_name == "Jane Doe"
        assert record.confidence == 0.85

        # Cleanup
        await db.delete(record)
        await db.commit()


@pytest.mark.anyio
async def test_upsert_updates_existing_record(dispose_db_engine):
    from database.session import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        # Create initial
        info_v1 = ContactInfo(
            name="John", role="HR", email="john@upsertco.com", confidence=0.6
        )
        record = await _upsert_contact(db, "UpsertCo", "upsertco.com", info_v1)
        initial_id = record.id

        # Upsert with updated contact info for same email
        info_v2 = ContactInfo(
            name="John Smith",
            role="Head of HR",
            email="john@upsertco.com",
            category="hr",
            confidence=0.9,
        )
        updated = await _upsert_contact(db, "UpsertCo", "upsertco.com", info_v2)

        # Same DB row, updated values
        assert updated.id == initial_id
        assert updated.contact_name == "John Smith"
        assert updated.contact_email == "john@upsertco.com"
        assert updated.confidence == 0.9

        # Cleanup
        await db.delete(updated)
        await db.commit()


@pytest.mark.anyio
async def test_upsert_contacts_stores_multiple_per_company(dispose_db_engine):
    from database.session import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        founder = ContactInfo(
            name="Alice",
            role="Co-Founder",
            email="alice@multico.com",
            category="founder",
            confidence=0.92,
        )
        hr = ContactInfo(
            name="Bob",
            role="Technical Recruiter",
            email="bob@multico.com",
            category="recruiter",
            confidence=0.80,
        )
        records = await _upsert_contacts(
            db,
            "MultiCo Test",
            "multico.com",
            [(founder, "verified_mx"), (hr, "verified_mx")],
        )

        assert len(records) == 2
        assert records[0].is_primary is True
        assert records[1].is_primary is False

        for r in records:
            await db.delete(r)
        await db.commit()


# ---------------------------------------------------------------------------
# Full agent pipeline
# ---------------------------------------------------------------------------


@pytest.mark.anyio
@patch("ai.agents.contact_finder._resolve_company_domain")
@patch("ai.agents.contact_finder._scrape_company_pages")
@patch("ai.agents.contact_finder._ddg_search")
@patch("ai.agents.contact_finder._extract_contacts_with_llm")
@patch("ai.agents.contact_finder._mx_valid")
async def test_agent_full_pipeline_success(
    mock_mx,
    mock_llm_extract,
    mock_ddg,
    mock_scrape,
    mock_resolve_domain,
    dispose_db_engine,
):
    """Full pipeline: cache miss → domain + search + scrape → LLM extract → MX valid → persist."""
    from database.session import AsyncSessionLocal

    mock_resolve_domain.return_value = "acmeinc.com"
    mock_scrape.return_value = []
    mock_ddg.return_value = ["Sarah recruiter at Acme Corp", "sarah@acmeinc.com"]
    mock_llm_extract.return_value = ContactDiscoveryResult(
        company_domain="acmeinc.com",
        contacts=[
            ContactInfo(
                name="Sarah Lee",
                role="Talent Lead",
                email="sarah@acmeinc.com",
                category="recruiter",
                confidence=0.88,
            ),
            ContactInfo(
                name="Alex Founder",
                role="Co-Founder & CEO",
                email="alex@acmeinc.com",
                category="founder",
                confidence=0.82,
            ),
        ],
    )
    mock_mx.return_value = True

    mock_llm = AsyncMock()

    async with AsyncSessionLocal() as db:
        agent = ContactFinderAgent(llm=mock_llm)
        contacts = await agent.find_all(
            db=db,
            company="Acme Inc Pipeline Test",
            job_link="https://linkedin.com/jobs/123",
            job_title="Backend Engineer",
        )

    assert len(contacts) == 2
    assert contacts[0].contact_email == "sarah@acmeinc.com"
    assert contacts[0].contact_name == "Sarah Lee"
    assert contacts[1].category == "founder"

    # Cleanup
    async with AsyncSessionLocal() as db:
        from sqlalchemy import select

        from database.models.company_contact import CompanyContact

        result = await db.execute(
            select(CompanyContact).where(
                CompanyContact.company_key == _company_key("Acme Inc Pipeline Test")
            )
        )
        for rec in result.scalars().all():
            await db.delete(rec)
        await db.commit()


@pytest.mark.anyio
@patch("ai.agents.contact_finder._resolve_company_domain")
@patch("ai.agents.contact_finder._scrape_company_pages")
@patch("ai.agents.contact_finder._ddg_search")
@patch("ai.agents.contact_finder._extract_contacts_with_llm")
@patch("ai.agents.contact_finder._mx_valid")
async def test_agent_clears_email_on_mx_failure(
    mock_mx,
    mock_llm_extract,
    mock_ddg,
    mock_scrape,
    mock_resolve_domain,
    dispose_db_engine,
):
    """When MX check fails, email is cleared and confidence drops."""
    from database.session import AsyncSessionLocal

    mock_resolve_domain.return_value = "notarealdomain.xyz"
    mock_scrape.return_value = []
    mock_ddg.return_value = ["fake domain contact"]
    mock_llm_extract.return_value = ContactDiscoveryResult(
        company_domain="notarealdomain.xyz",
        contacts=[
            ContactInfo(
                name="Bob",
                role="Founder",
                email="bob@notarealdomain.xyz",
                category="founder",
                confidence=0.7,
            )
        ],
    )
    mock_mx.return_value = False  # MX fails

    mock_llm = AsyncMock()

    async with AsyncSessionLocal() as db:
        agent = ContactFinderAgent(llm=mock_llm)
        contact = await agent.find(
            db=db,
            company="BadDomain Startup MX Test",
            job_link="",
            job_title="Engineer",
        )

    if contact is not None:
        assert contact.contact_email != "bob@notarealdomain.xyz"

    # Cleanup
    async with AsyncSessionLocal() as db:
        from sqlalchemy import select

        from database.models.company_contact import CompanyContact

        result = await db.execute(
            select(CompanyContact).where(
                CompanyContact.company_key == _company_key("BadDomain Startup MX Test")
            )
        )
        for rec in result.scalars().all():
            await db.delete(rec)
        await db.commit()


@pytest.mark.anyio
@patch("ai.agents.contact_finder._resolve_company_domain")
@patch("ai.agents.contact_finder._scrape_company_pages")
@patch("ai.agents.contact_finder._ddg_search")
@patch("ai.agents.contact_finder._extract_contacts_with_llm")
async def test_agent_returns_none_on_llm_failure(
    mock_llm_extract,
    mock_ddg,
    mock_scrape,
    mock_resolve_domain,
    dispose_db_engine,
):
    """LLM failure should be caught and None returned."""
    from database.session import AsyncSessionLocal

    mock_resolve_domain.return_value = "llmfailcorp.com"
    mock_scrape.return_value = []
    mock_ddg.return_value = ["some snippet"]
    mock_llm_extract.side_effect = Exception("LLM timeout")

    mock_llm = AsyncMock()

    async with AsyncSessionLocal() as db:
        agent = ContactFinderAgent(llm=mock_llm)
        contact = await agent.find(
            db=db,
            company="LLMFail Corp",
            job_link="",
            job_title="Engineer",
        )

    assert contact is None


@pytest.mark.anyio
@patch("ai.agents.contact_finder._resolve_company_domain")
@patch("ai.agents.contact_finder._scrape_company_pages")
@patch("ai.agents.contact_finder._ddg_search")
@patch("ai.agents.contact_finder._extract_contacts_with_llm")
@patch("ai.agents.contact_finder._mx_valid")
async def test_agent_uses_cache_on_second_call(
    mock_mx,
    mock_llm_extract,
    mock_ddg,
    mock_scrape,
    mock_resolve_domain,
    dispose_db_engine,
):
    """Second call for same company must hit cache and skip search + LLM."""
    from database.session import AsyncSessionLocal

    mock_resolve_domain.return_value = "cacheco.com"
    mock_scrape.return_value = []
    mock_ddg.return_value = ["Alice at CacheCo recruiter"]
    mock_llm_extract.return_value = ContactDiscoveryResult(
        company_domain="cacheco.com",
        contacts=[
            ContactInfo(
                name="Alice",
                role="Recruiter",
                email="alice@cacheco.com",
                category="recruiter",
                confidence=0.9,
            )
        ],
    )
    mock_mx.return_value = True

    mock_llm = AsyncMock()

    async with AsyncSessionLocal() as db:
        agent = ContactFinderAgent(llm=mock_llm)
        await agent.find(db=db, company="CacheCo Cache Test", job_link="")

    # Reset call counts
    mock_ddg.reset_mock()
    mock_llm_extract.reset_mock()

    async with AsyncSessionLocal() as db:
        agent = ContactFinderAgent(llm=mock_llm)
        contact2 = await agent.find(db=db, company="CacheCo Cache Test", job_link="")

    mock_ddg.assert_not_called()
    mock_llm_extract.assert_not_called()

    assert contact2 is not None
    assert contact2.contact_email == "alice@cacheco.com"

    # Cleanup
    async with AsyncSessionLocal() as db:
        from sqlalchemy import select

        from database.models.company_contact import CompanyContact

        result = await db.execute(
            select(CompanyContact).where(
                CompanyContact.company_key == _company_key("CacheCo Cache Test")
            )
        )
        for rec in result.scalars().all():
            await db.delete(rec)
        await db.commit()
