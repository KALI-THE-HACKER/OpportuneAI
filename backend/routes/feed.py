from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ai.agents.contact_finder import (
    ContactFinderAgent,
    _company_key,
    _get_cached_contacts,
)
from ai.providers.factory import get_llm
from database.models.user import User
from database.repositories.processed_job_repository import ProcessedJobRepository
from database.session import get_db
from services.feed_service import FeedService
from utils.auth import get_current_user

router = APIRouter(tags=["feed"])


class CompanyContactSchema(BaseModel):
    id: int
    name: str | None = None
    role: str | None = None
    email: str | None = None
    linkedinUrl: str | None = None
    category: str = "general"
    source: str = "web_search"
    verificationStatus: str = "unverified"
    isPrimary: bool = False
    confidence: float = 0.0


class JobCardSchema(BaseModel):
    id: str
    title: str
    company: str
    companyLogo: str | None = None
    location: str
    workMode: str
    type: str
    salaryMin: int
    salaryMax: int
    currency: str
    postedAt: str
    description: str
    responsibilities: list[str] = []
    requirements: list[str] = []
    skills: list[str] = []
    matchScore: int = 50
    missingSkills: list[str] = []
    matchedSkills: list[str] = []
    experienceLevel: str = "Mid"
    saved: bool = False
    applied: bool = False
    link: str | None = None
    lastDateToApply: str | None = None
    applyUrl: str | None = None
    contactEmail: str | None = None
    contactName: str | None = None
    contactRole: str | None = None
    contacts: list[CompanyContactSchema] = []


class FeedResponseSchema(BaseModel):
    items: list[JobCardSchema]
    next_cursor: str | None = None
    total: int


@router.get("/api/feed", response_model=FeedResponseSchema)
async def get_feed(
    limit: int = Query(default=20, ge=1, le=100),
    cursor: str | None = Query(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FeedResponseSchema:
    """Retrieve the personalized, cached feed of job recommendations for the user."""
    feed_service = FeedService(db)
    feed_data = await feed_service.get_feed(user=user, limit=limit, cursor=cursor)
    return FeedResponseSchema(**feed_data)


@router.get("/api/jobs/{job_id}", response_model=JobCardSchema)
async def get_job_detail(
    job_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> JobCardSchema:
    """Retrieve detailed information for a single job."""
    try:
        numeric_id = int(job_id.replace("job-", ""))
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid job ID format: '{job_id}'",
        )

    repo = ProcessedJobRepository(db)
    job = await repo.get_by_id_with_raw(numeric_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job {job_id} not found",
        )

    feed_service = FeedService(db)
    applied_ids = await feed_service.get_applied_job_ids(user)
    is_applied = numeric_id in applied_ids
    contacts = await _get_cached_contacts(db, _company_key(job.company))

    job_card = FeedService.format_job_card(
        job, user=user, is_applied=is_applied, contacts=contacts
    )
    return JobCardSchema(**job_card)


def _parse_job_id(job_id: str) -> int:
    try:
        return int(job_id.replace("job-", ""))
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid job ID format: '{job_id}'",
        )


@router.get("/api/jobs/{job_id}/contacts", response_model=list[CompanyContactSchema])
async def get_job_contacts(
    job_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[CompanyContactSchema]:
    """Return cached Founder & HR/Recruiting contacts for a job's company."""
    numeric_id = _parse_job_id(job_id)
    repo = ProcessedJobRepository(db)
    job = await repo.get_by_id_with_raw(numeric_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job {job_id} not found",
        )
    contacts = await _get_cached_contacts(db, _company_key(job.company))
    return [CompanyContactSchema(**FeedService.format_contact(c)) for c in contacts]


@router.post(
    "/api/jobs/{job_id}/contacts/discover",
    response_model=list[CompanyContactSchema],
)
async def discover_job_contacts(
    job_id: str,
    force_refresh: bool = Query(default=False),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[CompanyContactSchema]:
    """Run (or refresh) Founder & HR/Recruiting contact discovery for a job's company."""
    numeric_id = _parse_job_id(job_id)
    repo = ProcessedJobRepository(db)
    job = await repo.get_by_id_with_raw(numeric_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job {job_id} not found",
        )

    llm = get_llm()
    agent = ContactFinderAgent(llm)
    contacts = await agent.find_all(
        db=db,
        company=job.company,
        job_link=job.raw_job.link if job.raw_job else "",
        job_title=job.job_title,
        force_refresh=force_refresh,
    )

    primary = next(
        (c for c in contacts if c.contact_email),
        contacts[0] if contacts else None,
    )
    if primary and (not job.contact_email or force_refresh):
        job.contact_email = primary.contact_email
        job.contact_name = primary.contact_name
        job.contact_role = primary.contact_role
        await db.commit()

    return [CompanyContactSchema(**FeedService.format_contact(c)) for c in contacts]
