import re


def clean_text(raw: str) -> str:
    """Collapse whitespace and drop control characters picked up from PDFs/OCR."""
    text = re.sub(r"[ \t]+", " ", raw)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = "".join(ch for ch in text if ch == "\n" or ch.isprintable())
    return text.strip()
