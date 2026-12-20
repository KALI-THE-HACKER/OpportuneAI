"""Render a TailoredResume into plain text, DOCX, or PDF bytes."""

import html
from io import BytesIO

import pymupdf
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

from ai.agents.resume_tailor import TailoredResume


def render_resume_text(resume: TailoredResume) -> str:
    """Render a TailoredResume into clean, ATS-friendly plain text."""
    lines: list[str] = [resume.full_name]
    if resume.headline:
        lines.append(resume.headline)
    if resume.contact_line:
        lines.append(resume.contact_line)

    if resume.summary:
        lines.extend(["", "SUMMARY", "-" * 40, resume.summary])

    if resume.skills:
        lines.extend(["", "SKILLS", "-" * 40, ", ".join(resume.skills)])

    if resume.experience:
        lines.extend(["", "EXPERIENCE", "-" * 40])
        for exp in resume.experience:
            meta = " | ".join(p for p in [exp.company, exp.location, exp.duration] if p)
            lines.append(f"{exp.role}" + (f" — {meta}" if meta else ""))
            for bullet in exp.bullets:
                lines.append(f"  • {bullet}")
            lines.append("")

    if resume.projects:
        lines.extend(["", "PROJECTS", "-" * 40])
        for proj in resume.projects:
            stack = f" ({', '.join(proj.tech_stack)})" if proj.tech_stack else ""
            lines.append(f"{proj.name}{stack}")
            for bullet in proj.bullets:
                lines.append(f"  • {bullet}")
            lines.append("")

    if resume.education:
        lines.extend(["", "EDUCATION", "-" * 40])
        for edu in resume.education:
            meta = " | ".join(p for p in [edu.institution, edu.year] if p)
            lines.append(f"{edu.degree}" + (f" — {meta}" if meta else ""))
            if edu.details:
                lines.append(f"  {edu.details}")

    if resume.certifications:
        lines.extend(["", "CERTIFICATIONS", "-" * 40])
        for cert in resume.certifications:
            lines.append(f"  • {cert}")

    return "\n".join(lines).strip() + "\n"


def _add_bottom_border(paragraph) -> None:
    """Add a subtle bottom border to a DOCX section heading paragraph."""
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "2")
    bottom.set(qn("w:color"), "CBD5E1")
    p_bdr.append(bottom)
    p_pr.append(p_bdr)


def _add_docx_section_heading(doc: Document, title: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(title.upper())
    run.bold = True
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)
    _add_bottom_border(p)


def render_resume_docx(resume: TailoredResume) -> bytes:
    """Render a TailoredResume into a formatted .docx document."""
    doc = Document()

    for section in doc.sections:
        section.top_margin = Inches(0.6)
        section.bottom_margin = Inches(0.6)
        section.left_margin = Inches(0.65)
        section.right_margin = Inches(0.65)

    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Calibri"
    normal_style.font.size = Pt(10)
    normal_style.font.color.rgb = RGBColor(0x1F, 0x29, 0x37)

    # Header: Name, Headline, Contact
    name_p = doc.add_paragraph()
    name_p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    name_p.paragraph_format.space_before = Pt(0)
    name_p.paragraph_format.space_after = Pt(2)
    name_run = name_p.add_run(resume.full_name)
    name_run.bold = True
    name_run.font.size = Pt(18)
    name_run.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)

    if resume.headline:
        hl_p = doc.add_paragraph()
        hl_p.paragraph_format.space_before = Pt(0)
        hl_p.paragraph_format.space_after = Pt(2)
        hl_run = hl_p.add_run(resume.headline)
        hl_run.font.size = Pt(10.5)
        hl_run.font.color.rgb = RGBColor(0x47, 0x55, 0x69)

    if resume.contact_line:
        c_p = doc.add_paragraph()
        c_p.paragraph_format.space_before = Pt(0)
        c_p.paragraph_format.space_after = Pt(6)
        c_run = c_p.add_run(resume.contact_line)
        c_run.font.size = Pt(9)
        c_run.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)

    if resume.summary:
        _add_docx_section_heading(doc, "Summary")
        s_p = doc.add_paragraph(resume.summary)
        s_p.paragraph_format.space_before = Pt(0)
        s_p.paragraph_format.space_after = Pt(4)

    if resume.skills:
        _add_docx_section_heading(doc, "Skills")
        sk_p = doc.add_paragraph(", ".join(resume.skills))
        sk_p.paragraph_format.space_before = Pt(0)
        sk_p.paragraph_format.space_after = Pt(4)

    if resume.experience:
        _add_docx_section_heading(doc, "Experience")
        for exp in resume.experience:
            hdr = doc.add_paragraph()
            hdr.paragraph_format.space_before = Pt(4)
            hdr.paragraph_format.space_after = Pt(1)
            hdr.paragraph_format.keep_with_next = True
            r_role = hdr.add_run(exp.role)
            r_role.bold = True
            meta = " | ".join(p for p in [exp.company, exp.location, exp.duration] if p)
            if meta:
                r_meta = hdr.add_run(f" — {meta}")
                r_meta.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
            for bullet in exp.bullets:
                bp = doc.add_paragraph(bullet, style="List Bullet")
                bp.paragraph_format.space_before = Pt(0)
                bp.paragraph_format.space_after = Pt(1.5)

    if resume.projects:
        _add_docx_section_heading(doc, "Projects")
        for proj in resume.projects:
            hdr = doc.add_paragraph()
            hdr.paragraph_format.space_before = Pt(4)
            hdr.paragraph_format.space_after = Pt(1)
            hdr.paragraph_format.keep_with_next = True
            r_proj = hdr.add_run(proj.name)
            r_proj.bold = True
            if proj.tech_stack:
                r_stack = hdr.add_run(f" ({', '.join(proj.tech_stack)})")
                r_stack.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
            for bullet in proj.bullets:
                bp = doc.add_paragraph(bullet, style="List Bullet")
                bp.paragraph_format.space_before = Pt(0)
                bp.paragraph_format.space_after = Pt(1.5)

    if resume.education:
        _add_docx_section_heading(doc, "Education")
        for edu in resume.education:
            ep = doc.add_paragraph()
            ep.paragraph_format.space_before = Pt(2)
            ep.paragraph_format.space_after = Pt(1)
            r_deg = ep.add_run(edu.degree)
            r_deg.bold = True
            meta = " | ".join(p for p in [edu.institution, edu.year] if p)
            if meta:
                r_meta = ep.add_run(f" — {meta}")
                r_meta.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
            if edu.details:
                dp = doc.add_paragraph(edu.details)
                dp.paragraph_format.space_before = Pt(0)
                dp.paragraph_format.space_after = Pt(2)

    if resume.certifications:
        _add_docx_section_heading(doc, "Certifications")
        for cert in resume.certifications:
            cp = doc.add_paragraph(cert, style="List Bullet")
            cp.paragraph_format.space_before = Pt(0)
            cp.paragraph_format.space_after = Pt(1)

    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _esc(text: str) -> str:
    return html.escape(text, quote=True)


def render_resume_pdf(resume: TailoredResume) -> bytes:
    """Render a TailoredResume into a clean multi-page PDF using PyMuPDF Story."""
    sections_html: list[str] = []

    if resume.summary:
        sections_html.append(
            f"<h2>Summary</h2><p class='body-text'>{_esc(resume.summary)}</p>"
        )

    if resume.skills:
        skills_text = ", ".join(_esc(s) for s in resume.skills)
        sections_html.append(f"<h2>Skills</h2><p class='body-text'>{skills_text}</p>")

    if resume.experience:
        exp_items = []
        for exp in resume.experience:
            meta = " | ".join(
                _esc(p) for p in [exp.company, exp.location, exp.duration] if p
            )
            bullets_html = "".join(f"<li>{_esc(b)}</li>" for b in exp.bullets)
            exp_items.append(
                f"<div class='item'>"
                f"<div class='item-hdr'><strong>{_esc(exp.role)}</strong>"
                + (f" <span class='meta'>— {meta}</span>" if meta else "")
                + "</div>"
                + (f"<ul>{bullets_html}</ul>" if bullets_html else "")
                + "</div>"
            )
        sections_html.append(f"<h2>Experience</h2>{''.join(exp_items)}")

    if resume.projects:
        proj_items = []
        for proj in resume.projects:
            stack = (
                f" <span class='meta'>({', '.join(_esc(t) for t in proj.tech_stack)})</span>"
                if proj.tech_stack
                else ""
            )
            bullets_html = "".join(f"<li>{_esc(b)}</li>" for b in proj.bullets)
            proj_items.append(
                f"<div class='item'>"
                f"<div class='item-hdr'><strong>{_esc(proj.name)}</strong>{stack}</div>"
                + (f"<ul>{bullets_html}</ul>" if bullets_html else "")
                + "</div>"
            )
        sections_html.append(f"<h2>Projects</h2>{''.join(proj_items)}")

    if resume.education:
        edu_items = []
        for edu in resume.education:
            meta = " | ".join(_esc(p) for p in [edu.institution, edu.year] if p)
            details = (
                f"<div class='edu-details'>{_esc(edu.details)}</div>"
                if edu.details
                else ""
            )
            edu_items.append(
                f"<div class='item'>"
                f"<div class='item-hdr'><strong>{_esc(edu.degree)}</strong>"
                + (f" <span class='meta'>— {meta}</span>" if meta else "")
                + f"</div>{details}</div>"
            )
        sections_html.append(f"<h2>Education</h2>{''.join(edu_items)}")

    if resume.certifications:
        cert_bullets = "".join(f"<li>{_esc(c)}</li>" for c in resume.certifications)
        sections_html.append(f"<h2>Certifications</h2><ul>{cert_bullets}</ul>")

    html_doc = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body {{
    font-family: Helvetica, Arial, sans-serif;
    font-size: 9.5pt;
    line-height: 1.38;
    color: #1f2937;
  }}
  h1 {{
    font-size: 18pt;
    color: #0f172a;
    margin: 0 0 2pt 0;
  }}
  .headline {{
    font-size: 10.5pt;
    color: #475569;
    margin: 0 0 2pt 0;
  }}
  .contact {{
    font-size: 8.8pt;
    color: #64748b;
    margin: 0 0 8pt 0;
  }}
  h2 {{
    font-size: 9.5pt;
    text-transform: uppercase;
    letter-spacing: 0.6pt;
    color: #1e293b;
    border-bottom: 1pt solid #cbd5e1;
    padding-bottom: 2pt;
    margin: 10pt 0 4pt 0;
  }}
  .body-text {{
    margin: 0 0 4pt 0;
  }}
  .item {{
    margin-bottom: 5pt;
  }}
  .item-hdr {{
    margin-bottom: 1.5pt;
  }}
  .meta {{
    color: #475569;
    font-weight: normal;
  }}
  ul {{
    margin: 1pt 0 3pt 14pt;
    padding: 0;
  }}
  li {{
    margin-bottom: 1.5pt;
  }}
  .edu-details {{
    color: #475569;
    font-size: 9pt;
  }}
</style>
</head>
<body>
  <h1>{_esc(resume.full_name)}</h1>
  {f"<div class='headline'>{_esc(resume.headline)}</div>" if resume.headline else ""}
  {f"<div class='contact'>{_esc(resume.contact_line)}</div>" if resume.contact_line else ""}
  {"".join(sections_html)}
</body>
</html>"""

    story = pymupdf.Story(html=html_doc)
    mediabox = pymupdf.paper_rect("letter")
    margin = 40
    where = mediabox + (margin, margin, -margin, -margin)

    buf = BytesIO()
    writer = pymupdf.DocumentWriter(buf)
    more = True
    while more:
        dev = writer.begin_page(mediabox)
        more, _ = story.place(where)
        story.draw(dev, None)
        writer.end_page()
    writer.close()
    return buf.getvalue()
