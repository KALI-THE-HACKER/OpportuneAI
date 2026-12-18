from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from database.base import Base


class CompanyContact(Base):
    """Cache table storing discovered HR / Founder contacts per company.

    Supports multiple contacts per company (e.g., Founders, HR, Recruiters)
    to avoid re-running the Contact Finder Agent across jobs from the same company.
    """

    __tablename__ = "company_contacts"
    __table_args__ = (
        UniqueConstraint(
            "company_key",
            "contact_email",
            name="uq_company_contacts_key_email",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Normalized lowercase company name used as lookup key (multiple contacts per company)
    company_key: Mapped[str] = mapped_column(String(300), nullable=False, index=True)
    company_name: Mapped[str] = mapped_column(String(300), nullable=False)
    domain: Mapped[str | None] = mapped_column(String(253), nullable=True)
    contact_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    contact_role: Mapped[str | None] = mapped_column(String(200), nullable=True)
    contact_email: Mapped[str | None] = mapped_column(String(320), nullable=True)
    linkedin_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False, default="general")
    source: Mapped[str] = mapped_column(
        String(50), nullable=False, default="web_search"
    )
    verification_status: Mapped[str] = mapped_column(
        String(50), nullable=False, default="unverified"
    )
    is_primary: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )
