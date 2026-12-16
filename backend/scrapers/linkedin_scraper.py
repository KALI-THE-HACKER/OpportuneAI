import time
from typing import Any, Dict, List
from urllib.parse import urlencode

from bs4 import BeautifulSoup
from linkedin_jobs_scraper.filters import (
    ExperienceLevelFilters,
    TimeFilters,
    TypeFilters,
)

from scrapers.obscura_browser import obscura_session
from utils.logging_config import get_feature_logger, log_dev, log_dev_error

logger = get_feature_logger("ingestion")

_JOB_TYPE_MAP = {
    TypeFilters.FULL_TIME: "F",
    TypeFilters.PART_TIME: "P",
    TypeFilters.CONTRACT: "C",
    TypeFilters.INTERNSHIP: "I",
    TypeFilters.VOLUNTEER: "V",
}

_EXPERIENCE_MAP = {
    ExperienceLevelFilters.ENTRY_LEVEL: "2",
    ExperienceLevelFilters.SENIOR: "4",
    ExperienceLevelFilters.MANAGER: "5",
    ExperienceLevelFilters.DIRECTOR: "5",
    ExperienceLevelFilters.EXECUTIVE: "6",
}


def _build_linkedin_search_url(
    job_title: str,
    location: str,
    job_type: List[TypeFilters],
    experience_level: List[ExperienceLevelFilters],
    start: int = 0,
) -> str:
    """Build LinkedIn public jobs search URL with filter query parameters."""
    params: dict[str, str | int] = {
        "keywords": job_title,
        "location": location,
        "f_TPR": TimeFilters.MONTH.value,
        "start": start,
    }
    jt_codes = [_JOB_TYPE_MAP[jt] for jt in job_type if jt in _JOB_TYPE_MAP]
    if jt_codes:
        params["f_JT"] = ",".join(jt_codes)

    exp_codes = [
        _EXPERIENCE_MAP[exp] for exp in experience_level if exp in _EXPERIENCE_MAP
    ]
    if exp_codes:
        params["f_E"] = ",".join(dict.fromkeys(exp_codes))

    return f"https://www.linkedin.com/jobs/search/?{urlencode(params)}"


def _parse_linkedin_cards(html: str) -> list[dict[str, str]]:
    """Extract job cards from a LinkedIn public jobs search page."""
    soup = BeautifulSoup(html, "html.parser")
    cards = soup.select("ul.jobs-search__results-list li, div.base-search-card")
    results: list[dict[str, str]] = []
    seen_links: set[str] = set()

    for card in cards:
        title_el = card.select_one("h3.base-search-card__title, a.base-card__full-link")
        company_el = card.select_one(
            "h4.base-search-card__subtitle a, h4.base-search-card__subtitle"
        )
        location_el = card.select_one("span.job-search-card__location")
        date_el = card.select_one("time")
        link_el = card.select_one("a.base-card__full-link, a[href*='/jobs/view/']")

        title = title_el.get_text(strip=True) if title_el else ""
        company = company_el.get_text(strip=True) if company_el else ""
        location = location_el.get_text(strip=True) if location_el else ""
        date_posted = (
            date_el.get("datetime", "") or date_el.get_text(strip=True)
            if date_el
            else ""
        )
        link = link_el.get("href", "").split("?")[0] if link_el else ""

        if not title or not link or link in seen_links:
            continue
        seen_links.add(link)
        results.append(
            {
                "title": title,
                "company": company,
                "location": location,
                "date_posted": str(date_posted),
                "link": link,
                "description": "",
            }
        )

    return results


def _fetch_job_description(page: Any, job_url: str) -> str:
    """Fetch the job description text from a LinkedIn job detail page."""
    try:
        page.goto(job_url, wait_until="domcontentloaded", timeout=20000)
        time.sleep(1.5)
        soup = BeautifulSoup(page.content(), "html.parser")
        desc_el = soup.select_one(
            "div.show-more-less-html__markup, div.description__text"
        )
        return desc_el.get_text("\n", strip=True) if desc_el else ""
    except Exception:
        return ""


def scrape_linkedin_jobs(
    job_title: str = "Software Engineer Intern",
    locations: List[str] | None = None,
    job_type: List[TypeFilters] | None = None,
    experience_level: List[ExperienceLevelFilters] | None = None,
    limit: int = 20,
    headless: bool = True,
) -> Dict[str, Any]:
    """Scrape LinkedIn job listings using Obscura headless stealth browser."""
    if locations is None:
        locations = ["India"]
    if job_type is None:
        job_type = [TypeFilters.INTERNSHIP]
    if experience_level is None:
        experience_level = [ExperienceLevelFilters.ENTRY_LEVEL]

    jobs_data: list[dict[str, Any]] = []
    errors: list[str] = []

    logger.info(
        f"[LinkedIn] [START] Initializing Obscura scraper for role='{job_title}', locations={locations}, limit={limit}, headless={headless}"
    )
    log_dev(
        "LINKEDIN_SCRAPER_INIT",
        {
            "job_title": job_title,
            "locations": locations,
            "limit": limit,
            "headless": headless,
        },
        logger_name="ingestion",
    )

    try:
        with obscura_session() as (_browser, _context, page):
            for location in locations:
                start = 0
                while len(jobs_data) < limit:
                    url = _build_linkedin_search_url(
                        job_title=job_title,
                        location=location,
                        job_type=job_type,
                        experience_level=experience_level,
                        start=start,
                    )
                    page.goto(url, wait_until="domcontentloaded", timeout=25000)
                    time.sleep(2.0)

                    html = page.content()
                    lower_snippet = html[:1000].lower()
                    if any(
                        t in lower_snippet
                        for t in ["authwall", "checkpoint", "security check"]
                    ):
                        err_str = f"LinkedIn anti-bot/login wall detected on {url}"
                        logger.error(f"[LinkedIn] [ERROR:ANTI_BOT_BLOCKED] {err_str}")
                        log_dev_error(
                            "LINKEDIN_ANTI_BOT_BLOCKED",
                            err_str,
                            context={"job_title": job_title, "locations": locations},
                            logger_name="ingestion",
                        )
                        errors.append(err_str)
                        break

                    cards = _parse_linkedin_cards(html)
                    if not cards:
                        break

                    for card in cards:
                        if len(jobs_data) >= limit:
                            break
                        card["description"] = _fetch_job_description(page, card["link"])
                        jobs_data.append(card)
                        logger.info(
                            f"[LinkedIn] [SCRAPED #{len(jobs_data)}] '{card['title']}' at '{card['company']}' ({card['location']})"
                        )

                    start += 25
                    time.sleep(2.0)
    except Exception as e:
        logger.error(
            f"[LinkedIn] [ERROR:EXECUTION] LinkedIn Obscura scraper run failed: {e}",
            exc_info=True,
        )
        log_dev_error(
            "LINKEDIN_RUN_EXECUTION_FAILED",
            e,
            context={"job_title": job_title, "locations": locations},
            logger_name="ingestion",
        )
        raise

    logger.info(
        f"[LinkedIn] [FINISH] Scraping completed. Successfully collected {len(jobs_data)} jobs (encountered {len(errors)} error events)"
    )
    log_dev(
        "LINKEDIN_SCRAPER_END",
        {
            "jobs_collected": len(jobs_data),
            "errors_count": len(errors),
            "sample_job": jobs_data[0] if jobs_data else None,
        },
        logger_name="ingestion",
    )

    return {"jobs": jobs_data, "total_jobs": len(jobs_data), "errors": errors}
