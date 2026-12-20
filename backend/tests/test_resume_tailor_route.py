"""Tests for /api/resume/tailor and /api/resume/tailor/download routes."""

from io import BytesIO
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi import HTTPException
from starlette.datastructures import UploadFile

from ai.agents.resume_tailor import ResumeExperienceItem, TailoredResume
from database.models.processed_job import ProcessedJob
from database.models.user import User
from routes.resume import (
    TailorDownloadRequest,
    download_tailored_resume,
    tailor_resume_for_job,
)


@pytest.fixture
def anyio_backend():
    return "asyncio"


def _sample_resume() -> TailoredResume:
    return TailoredResume(
        full_name="Jane Doe",
        headline="Backend Engineer",
        contact_line="jane@example.com",
        summary="Python & FastAPI specialist.",
        skills=["Python", "FastAPI"],
        experience=[
            ResumeExperienceItem(
                role="Engineer",
                company="Acme",
                duration="2023-2025",
                bullets=["Shipped APIs."],
            )
        ],
        tailoring_notes=["Emphasized FastAPI."],
    )


@pytest.mark.anyio
async def test_tailor_resume_uses_existing_profile_resume():
    user = User(
        id=1,
        auth0_sub="auth0|1",
        email="jane@example.com",
        name="Jane Doe",
        resume_text="Jane Doe\nPrevious experience at Acme.",
        resume_file_name="jane_cv.pdf",
        skills=["Python"],
        resume_extracted_skills=["FastAPI"],
        preferred_roles=[],
    )
    job = ProcessedJob(
        id=42,
        raw_job_id=100,
        job_title="Backend Engineer",
        company="Beta Corp",
        skills=["Python", "FastAPI"],
        location="Remote",
        job_description="FastAPI backend role",
    )
    db = MagicMock()
    db.get = AsyncMock(return_value=job)
    db.commit = AsyncMock()

    expected = _sample_resume()

    with (
        patch("routes.resume.get_llm", return_value=MagicMock()),
        patch(
            "routes.resume.generate_tailored_resume",
            new=AsyncMock(return_value=expected),
        ) as mock_gen,
    ):
        res = await tailor_resume_for_job(
            job_id="job-42",
            custom_instructions="Keep it concise.",
            file=None,
            user=user,
            db=db,
        )

    assert res.resume == expected
    assert res.sourceFileName == "jane_cv.pdf"
    assert "Jane Doe" in res.plainText
    mock_gen.assert_awaited_once()


@pytest.mark.anyio
async def test_tailor_resume_accepts_uploaded_txt_and_persists_when_empty():
    user = User(
        id=2,
        auth0_sub="auth0|2",
        email="john@example.com",
        name="John Doe",
        resume_text=None,
        resume_file_name=None,
        skills=[],
        resume_extracted_skills=[],
        preferred_roles=[],
    )
    job = ProcessedJob(
        id=7,
        raw_job_id=70,
        job_title="ML Engineer",
        company="AI Labs",
        skills=["Python"],
        location="NYC",
        job_description="ML role",
    )
    db = MagicMock()
    db.get = AsyncMock(return_value=job)
    db.commit = AsyncMock()

    upload = UploadFile(
        filename="john_old.txt",
        file=BytesIO(b"John Doe\nWorked on ML pipelines."),
    )
    expected = _sample_resume()

    with (
        patch("routes.resume.get_llm", return_value=MagicMock()),
        patch(
            "routes.resume.generate_tailored_resume",
            new=AsyncMock(return_value=expected),
        ),
    ):
        res = await tailor_resume_for_job(
            job_id="7",
            custom_instructions=None,
            file=upload,
            user=user,
            db=db,
        )

    assert res.sourceFileName == "john_old.txt"
    assert user.resume_file_name == "john_old.txt"
    assert "John Doe" in (user.resume_text or "")
    db.commit.assert_awaited_once()


@pytest.mark.anyio
async def test_tailor_resume_raises_400_when_no_resume_available():
    user = User(
        id=3,
        auth0_sub="auth0|3",
        email="noresume@example.com",
        resume_text=None,
        skills=[],
        resume_extracted_skills=[],
        preferred_roles=[],
    )
    job = ProcessedJob(
        id=9,
        raw_job_id=90,
        job_title="SWE",
        company="Corp",
        skills=[],
        location="Remote",
        job_description="SWE role",
    )
    db = MagicMock()
    db.get = AsyncMock(return_value=job)

    with pytest.raises(HTTPException) as exc_info:
        await tailor_resume_for_job(
            job_id="9",
            custom_instructions=None,
            file=None,
            user=user,
            db=db,
        )
    assert exc_info.value.status_code == 400


@pytest.mark.anyio
async def test_download_tailored_resume_formats():
    user = User(id=1, auth0_sub="auth0|1", email="jane@example.com")
    resume = _sample_resume()

    for fmt, expected_media, expected_prefix in [
        ("pdf", "application/pdf", b"%PDF-"),
        (
            "docx",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            b"PK",
        ),
        ("txt", "text/plain; charset=utf-8", b"Jane Doe"),
    ]:
        resp = await download_tailored_resume(
            payload=TailorDownloadRequest(
                resume=resume,
                format=fmt,  # type: ignore[arg-type]
                company="Acme Corp",
                job_title="Backend Engineer",
            ),
            user=user,
        )
        assert resp.media_type == expected_media
        assert resp.body.startswith(expected_prefix)
        assert f".{fmt}" in resp.headers["content-disposition"]
