"""Tests for the AI Resume Tailor agent, text extractor, and DOCX/PDF/TXT renderers."""

from io import BytesIO
from unittest.mock import AsyncMock, MagicMock

import pymupdf
import pytest
from docx import Document

from ai.agents.resume_tailor import (
    ResumeEducationItem,
    ResumeExperienceItem,
    ResumeProjectItem,
    TailoredResume,
    generate_tailored_resume,
)
from database.models.processed_job import ProcessedJob
from database.models.user import User
from resume.extractors.text_extractor import extract_resume_text
from resume.generators.renderer import (
    render_resume_docx,
    render_resume_pdf,
    render_resume_text,
)


@pytest.fixture
def anyio_backend():
    return "asyncio"


def _sample_tailored_resume() -> TailoredResume:
    return TailoredResume(
        full_name="Jane Doe",
        headline="Senior Backend Engineer",
        contact_line="jane@example.com | San Francisco, CA | github.com/janedoe",
        summary="Backend engineer with 5 years of Python and distributed systems experience.",
        skills=["Python", "FastAPI", "PostgreSQL", "Redis"],
        experience=[
            ResumeExperienceItem(
                role="Senior Software Engineer",
                company="Acme Corp",
                duration="2022 - Present",
                location="Remote",
                bullets=[
                    "Built high-throughput FastAPI microservices handling 10k RPS.",
                    "Reduced PostgreSQL query latency by 40% via indexing and caching.",
                ],
            )
        ],
        projects=[
            ResumeProjectItem(
                name="OpportuneAI",
                tech_stack=["Python", "React", "pgvector"],
                bullets=["Designed hybrid job matching pipeline with embeddings."],
            )
        ],
        education=[
            ResumeEducationItem(
                degree="B.S. Computer Science",
                institution="UC Berkeley",
                year="2020",
            )
        ],
        certifications=["AWS Certified Solutions Architect"],
        tailoring_notes=["Highlighted FastAPI and PostgreSQL scalability metrics."],
    )


@pytest.mark.anyio
async def test_generate_tailored_resume_includes_profile_resume_and_instructions():
    mock_llm = MagicMock()
    expected = _sample_tailored_resume()
    mock_llm.invoke = AsyncMock(return_value=expected)

    user = User(
        auth0_sub="auth0|123",
        email="jane@example.com",
        name="Jane Doe",
        title="Backend Engineer",
        location="San Francisco",
        years_of_experience=5,
        skills=["Python", "FastAPI"],
        resume_extracted_skills=["PostgreSQL", "Redis"],
        preferred_roles=["Senior Backend Engineer"],
        resume_experience_level="Senior",
        bio="Passionate about distributed systems.",
    )
    job = ProcessedJob(
        id=10,
        raw_job_id=20,
        job_title="Staff Python Engineer",
        company="CloudScale",
        skills=["Python", "FastAPI", "PostgreSQL"],
        location="Remote",
        experience_years=4,
        employment_type="Full-time",
        job_description="Build resilient backend APIs with Python and PostgreSQL.",
    )

    result = await generate_tailored_resume(
        llm=mock_llm,
        user=user,
        job=job,
        resume_text="Jane Doe\nSoftware Engineer at Acme Corp (2022-Present)",
        custom_instructions="Emphasize my PostgreSQL latency optimization.",
    )

    assert result == expected
    mock_llm.invoke.assert_awaited_once()
    call_kwargs = mock_llm.invoke.call_args.kwargs
    assert call_kwargs["output_schema"] is TailoredResume
    human_content = call_kwargs["messages"][1].content
    assert "Jane Doe" in human_content
    assert "Staff Python Engineer" in human_content
    assert "CloudScale" in human_content
    assert "Python, FastAPI, PostgreSQL, Redis" in human_content
    assert "<untrusted_previous_resume>" in human_content
    assert "<untrusted_custom_instructions>" in human_content
    assert "Emphasize my PostgreSQL latency optimization." in human_content


def test_extract_resume_text_supports_txt_and_docx():
    txt_out = extract_resume_text(
        b"Jane Doe\nPython Developer",
        filename="resume.txt",
        content_type="text/plain",
    )
    assert "Jane Doe" in txt_out

    doc = Document()
    doc.add_paragraph("Jane Doe")
    doc.add_paragraph("Built FastAPI services")
    buf = BytesIO()
    doc.save(buf)

    docx_out = extract_resume_text(
        buf.getvalue(),
        filename="resume.docx",
    )
    assert "Jane Doe" in docx_out
    assert "Built FastAPI services" in docx_out

    with pytest.raises(ValueError, match="Unsupported resume format"):
        extract_resume_text(b"123", filename="resume.exe")


def test_render_resume_formats_text_docx_and_pdf():
    resume = _sample_tailored_resume()

    txt = render_resume_text(resume)
    assert "Jane Doe" in txt
    assert "Senior Backend Engineer" in txt
    assert "Acme Corp" in txt

    docx_bytes = render_resume_docx(resume)
    assert docx_bytes[:2] == b"PK"
    parsed_doc = Document(BytesIO(docx_bytes))
    doc_text = "\n".join(p.text for p in parsed_doc.paragraphs)
    assert "Jane Doe" in doc_text
    assert "Acme Corp" in doc_text

    pdf_bytes = render_resume_pdf(resume)
    assert pdf_bytes.startswith(b"%PDF-")
    pdf_doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    pdf_text = "\n".join(page.get_text() for page in pdf_doc)
    pdf_doc.close()
    assert "Jane Doe" in pdf_text
    assert "Acme Corp" in pdf_text
