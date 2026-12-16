"""Tests for the AI Outreach Generator and /api/outreach/generate route."""

from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from ai.agents.outreach_generator import OutreachEmail, generate_outreach_email
from database.models.processed_job import ProcessedJob
from database.models.user import User
from routes.outreach import GenerateOutreachRequest, generate_outreach


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_generate_outreach_email_uses_user_profile_and_custom_info():
    mock_llm = MagicMock()
    expected = OutreachEmail(
        subject="Backend Engineer Application - Jane Doe",
        body="Hi Hiring Team, I have 4 years of FastAPI and Python experience...",
    )
    mock_llm.invoke = AsyncMock(return_value=expected)

    user = User(
        auth0_sub="auth0|123",
        email="jane@example.com",
        name="Jane Doe",
        title="Senior Backend Engineer",
        years_of_experience=4,
        skills=["Python", "FastAPI"],
        resume_extracted_skills=["PostgreSQL", "FastAPI"],
        preferred_roles=["Backend Engineer"],
        resume_experience_level="Senior",
        bio="Built high-throughput distributed APIs.",
    )

    result = await generate_outreach_email(
        llm=mock_llm,
        user=user,
        job_title="Staff Python Engineer",
        company="Acme AI",
        job_description="We need someone experienced with Python, FastAPI, and PostgreSQL.",
        job_skills=["Python", "FastAPI", "PostgreSQL"],
        contact_name="Alex",
        contact_role="Engineering Manager",
        custom_info="Mention my open-source FastAPI caching library.",
    )

    assert result == expected
    mock_llm.invoke.assert_awaited_once()
    call_kwargs = mock_llm.invoke.call_args.kwargs
    messages = call_kwargs["messages"]
    assert call_kwargs["output_schema"] is OutreachEmail
    human_content = messages[1].content
    assert "Jane Doe" in human_content
    assert "Senior Backend Engineer" in human_content
    assert "Senior" in human_content
    assert "Python, FastAPI, PostgreSQL" in human_content
    assert "<untrusted_custom_info>" in human_content
    assert "Mention my open-source FastAPI caching library." in human_content


@pytest.mark.anyio
async def test_generate_outreach_email_without_custom_info_or_user():
    mock_llm = MagicMock()
    expected = OutreachEmail(
        subject="Application for Product Engineer",
        body="Hi there, I would love to apply...",
    )
    mock_llm.invoke = AsyncMock(return_value=expected)

    result = await generate_outreach_email(
        llm=mock_llm,
        user=None,
        job_title="Product Engineer",
        company="Beta Labs",
        job_description="Build great products.",
    )

    assert result == expected
    human_content = mock_llm.invoke.call_args.kwargs["messages"][1].content
    assert "<untrusted_custom_info>" not in human_content
    assert "Candidate" in human_content


@pytest.mark.anyio
async def test_generate_outreach_route_forwards_custom_info():
    mock_user = User(
        id=1,
        auth0_sub="auth0|123",
        email="jane@example.com",
        name="Jane Doe",
        title="Software Engineer",
        years_of_experience=3,
        skills=["TypeScript", "React"],
        resume_extracted_skills=[],
        preferred_roles=["Frontend Engineer"],
        bio="",
    )
    mock_job = ProcessedJob(
        id=42,
        raw_job_id=100,
        job_title="Frontend Engineer",
        company="Acme Corp",
        skills=["React", "TypeScript"],
        location="Remote",
        job_description="React + TS role",
        contact_name="Sam",
        contact_role="Recruiter",
    )
    mock_db = MagicMock()
    mock_db.get = AsyncMock(return_value=mock_job)

    expected = OutreachEmail(
        subject="Frontend Engineer @ Acme Corp",
        body="Hi Sam, excited to apply...",
    )

    with (
        patch("routes.outreach.get_llm", return_value=MagicMock()),
        patch(
            "routes.outreach.generate_outreach_email",
            new=AsyncMock(return_value=expected),
        ) as mock_gen,
    ):
        response = await generate_outreach(
            request=GenerateOutreachRequest(
                job_id="job-42",
                custom_info="Highlight my design system work.",
            ),
            current_user=mock_user,
            db=mock_db,
        )

    assert response.subject == expected.subject
    assert response.body == expected.body
    mock_gen.assert_awaited_once()
    assert (
        mock_gen.call_args.kwargs["custom_info"] == "Highlight my design system work."
    )
