import re
import json

SECTION_PATTERNS = {
    "abstract": r"(?i)^\s*abstract\b",
    "introduction": r"(?i)^\s*(\d+\.?\s*)?introduction\b",
    "methodology": r"(?i)^\s*(\d+\.?\s*)?(method|methodology|approach|architecture)\b",
    "results": r"(?i)^\s*(\d+\.?\s*)?(experiments|results|evaluation)\b",
    "limitations": r"(?i)^\s*(\d+\.?\s*)?(limitations|threats to validity|discussion)\b",
    "future_work": r"(?i)^\s*(\d+\.?\s*)?(future work|conclusion)\b",
}


def parse_pdf_into_sections(pdf_path: str, paper_id: str, year: int = 2025) -> dict:
    """Extracts text from an academic PDF and buckets it by standard paper sections."""
    import fitz  # PyMuPDF

    doc = fitz.open(pdf_path)
    full_text = "\n".join(page.get_text("text") for page in doc)
    lines = full_text.splitlines()

    sections = {"preamble": []}
    current_sec = "preamble"

    for line in lines:
        clean = line.strip()
        if not clean:
            continue
        matched = False
        if len(clean) < 60:  # Likely a header
            for sec_name, pattern in SECTION_PATTERNS.items():
                if re.match(pattern, clean):
                    current_sec = sec_name
                    sections.setdefault(current_sec, [])
                    matched = True
                    break
        if not matched:
            sections.setdefault(current_sec, []).append(clean)

    # Collapse line lists to strings
    merged = {k: " ".join(v) for k, v in sections.items() if v and k != "preamble"}
    return {
        "paper_id": paper_id,
        "year": year,
        "title": lines[0].strip() if lines else paper_id,
        "citations": [],
        "sections": merged,
    }


def chunk_papers_section_aware(
    papers: list[dict], max_words: int = 180, overlap: int = 30
) -> list[dict]:
    """Splits papers into metadata-tagged chunks without ever crossing section boundaries."""
    chunks = []
    chunk_uid = 0

    for paper in papers:
        for sec_type, text in paper.get("sections", {}).items():
            words = text.split()
            if not words:
                continue
            step = max(1, max_words - overlap)
            for start in range(0, len(words), step):
                window = " ".join(words[start : start + max_words])
                chunks.append({
                    "chunk_id": chunk_uid,
                    "paper_id": paper["paper_id"],
                    "title": paper["title"],
                    "year": paper["year"],
                    "section_type": sec_type,
                    "citations": paper.get("citations", []),
                    "text": f"[{paper['title']} | {sec_type.upper()}] {window}",
                    "raw_text": window,
                })
                chunk_uid += 1
                if start + max_words >= len(words):
                    break
    return chunks


def load_and_chunk(
    json_path: str = "sample_papers.json",
) -> tuple[list[dict], list[dict]]:
    with open(json_path, "r", encoding="utf-8") as f:
        papers = json.load(f)
    chunks = chunk_papers_section_aware(papers)
    return papers, chunks
