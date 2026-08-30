"""
Extracts raw text from uploaded files (spec section 4: PDF, DOCX, TXT,
PPTX supported here; images/audio/video are handled by separate
pipelines in later phases — OCR and speech-to-text — and are stubbed
below so the ingestion API surface is already stable).
"""
from pathlib import Path


def extract_text(file_path: str) -> str:
    ext = Path(file_path).suffix.lower()

    if ext == ".pdf":
        return _extract_pdf(file_path)
    if ext == ".docx":
        return _extract_docx(file_path)
    if ext == ".pptx":
        return _extract_pptx(file_path)
    if ext in (".txt", ".md", ".csv"):
        return _extract_txt(file_path)

    raise ValueError(f"Unsupported file type: {ext}")


def _extract_pdf(file_path: str) -> str:
    from pypdf import PdfReader
    reader = PdfReader(file_path)
    return "\n\n".join(page.extract_text() or "" for page in reader.pages)


def _extract_docx(file_path: str) -> str:
    import docx
    document = docx.Document(file_path)
    return "\n\n".join(p.text for p in document.paragraphs if p.text.strip())


def _extract_pptx(file_path: str) -> str:
    from pptx import Presentation
    prs = Presentation(file_path)
    slides_text = []
    for slide in prs.slides:
        texts = [shape.text for shape in slide.shapes if shape.has_text_frame and shape.text.strip()]
        if texts:
            slides_text.append("\n".join(texts))
    return "\n\n".join(slides_text)


def _extract_txt(file_path: str) -> str:
    return Path(file_path).read_text(encoding="utf-8", errors="ignore")
