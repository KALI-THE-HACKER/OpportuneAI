import asyncio
import re
from pathlib import Path

import yaml

from providers.base import BaseProvider
from providers.models.raw_jobs_data import RawJobData
from scrapers.naukri_scraper import scrape_naukri_jobs
from utils.hashing import compute_content_hash
from utils.logging_config import get_feature_logger

logger = get_feature_logger("ingestion")


def extract_naukri_job_id(url: str) -> str:
    """Extract a stable job id from a Naukri URL."""
    match = re.search(r"(\d+)(?:\?|$)", url)
    if match:
        return match.group(1)
    return url


class NaukriProvider(BaseProvider):
    async def fetch_jobs(self) -> list[RawJobData]:
        config_path = Path(__file__).resolve().parent.parent / "config" / "config.yml"

        role = "Software Engineer"
        locations = []
        if config_path.exists():
            try:
                with open(config_path, "r") as f:
                    config = yaml.safe_load(f) or {}
                scraper_config = config.get("scraper_config", {})
                role = scraper_config.get("job_title", "Software Engineer")
                locations = scraper_config.get("locations", [])
            except Exception as e:
                logger.warning(
                    f"[Naukri] Failed to read config.yml ({e}), using default role '{role}'"
                )

        logger.info(
            f"[Naukri] [START] Starting NaukriProvider for role='{role}', locations={locations}"
        )
        jobs: list[dict] = []

        if locations:
            for location in locations:
                logger.info(f"[Naukri] Scraping Naukri for location='{location}'...")
                jobs.extend(
                    await asyncio.to_thread(
                        scrape_naukri_jobs,
                        job_title=role,
                        location=location,
                        headless=True,
                    )
                )
        else:
            jobs = await asyncio.to_thread(
                scrape_naukri_jobs,
                job_title=role,
                headless=True,
            )

        raw_jobs: list[RawJobData] = []

        for job in jobs:
            raw_jobs.append(
                RawJobData(
                    source="naukri",
                    external_id=extract_naukri_job_id(job["link"]),
                    title=job["title"],
                    company=job["company"],
                    date_posted=job.get("date_posted") or "",
                    location=job["location"],
                    link=job["link"],
                    content_hash=compute_content_hash(
                        job["title"],
                        job["company"],
                        job.get("date_posted") or "",
                        job["location"],
                    ),
                    raw_payload={
                        "salary": job.get("salary"),
                        "experience": job.get("experience"),
                        "description": job.get("description", ""),
                    },
                )
            )

        seen_ids: set[str] = set()
        unique_jobs: list[RawJobData] = []

        for raw_job in raw_jobs:
            if raw_job.external_id in seen_ids:
                continue

            seen_ids.add(raw_job.external_id)
            unique_jobs.append(raw_job)

        logger.info(
            f"[Naukri] [SUCCESS] NaukriProvider normalized {len(unique_jobs)} unique jobs (filtered {len(raw_jobs) - len(unique_jobs)} internal duplicates)"
        )
        return unique_jobs
