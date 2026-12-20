"""Unified resume text extraction for PDF, DOCX, and plain-text uploads."""

from io import BytesIO
from pathlib import Path

from docx import Document

from resume.extractors.pdf import extract_text_from_pdf

SUPPORTED_RESUME_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}
SUPPORTED_RESUME_CONTENT_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/markdown",
}


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract plain text from a DOCX file supplied as raw bytes."""
    doc = Document(BytesIO(file_bytes))
    parts: list[str] = []

    for paragraph in doc.paragraphs:
        text = paragraph.text.strip()
        if text:
            parts.append(text)

    for table in doc.tables:
        for row in table.rows:
            row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_cells:
                parts.append(" | ".join(row_cells))

    return "\n".join(parts)


def extract_text_from_plain(file_bytes: bytes) -> str:
    """Decode plain-text or markdown resume bytes."""
    try:
        return file_bytes.decode("utf-8")
    except UnicodeDecodeError:
        return file_bytes.decode("latin-1", errors="replace")


def extract_resume_text(
    file_bytes: bytes,
    filename: str = "resume.pdf",
    content_type: str | None = None,
) -> str:
    """Extract text from a PDF, DOCX, or TXT/MD resume upload.

    Raises:
        ValueError: if the file extension/content type is unsupported or empty text.
    """
    ext = Path(filename).suffix.lower()
    ct = (content_type or "").lower().split(";")[0].strip()

    if ext == ".pdf" or ct == "application/pdf":
        text = extract_text_from_pdf(file_bytes)
    elif (
        ext == ".docx"
        or ct
        == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ):
        text = extract_text_from_docx(file_bytes)
    elif ext in {".txt", ".md"} or ct in {"text/plain", "text/markdown"}:
        text = extract_text_from_plain(file_bytes)
    else:
        raise ValueError(
            f"Unsupported resume format ({ext or ct or 'unknown'}). "
            "Supported formats: PDF, DOCX, TXT."
        )

    cleaned = text.strip()
    if not cleaned:
        raise ValueError(
            "Could not extract any readable text from the uploaded resume."
        )
    return cleaned
