"""
Resume parsing utilities.
Extracts text from PDF/DOCX and uses spaCy NLP to identify
candidate name, email, phone, skills, education, and experience.
"""
import re
import json
import logging
from pathlib import Path
from typing import Optional, List

logger = logging.getLogger(__name__)

# spaCy is optional — server works without it, name extraction will be skipped
try:
    import spacy
    nlp = spacy.load("en_core_web_sm")
except (ImportError, OSError):
    logger.warning("spaCy not available. Run: pip install spacy && python -m spacy download en_core_web_sm")
    nlp = None

try:
    from pdfminer.high_level import extract_text as pdf_extract_text
except ImportError:
    logger.warning("pdfminer not available. Run: pip install pdfminer.six")
    pdf_extract_text = None

try:
    from docx import Document
except ImportError:
    logger.warning("python-docx not available. Run: pip install python-docx")
    Document = None

# Common skills keyword list (extend as needed)
SKILLS_KEYWORDS = [
    "python", "java", "javascript", "typescript", "react", "angular", "vue",
    "node.js", "nodejs", "fastapi", "django", "flask", "spring", "sql", "postgresql",
    "mysql", "mongodb", "redis", "docker", "kubernetes", "aws", "azure", "gcp",
    "machine learning", "deep learning", "nlp", "tensorflow", "pytorch", "scikit-learn",
    "pandas", "numpy", "git", "ci/cd", "rest api", "graphql", "html", "css",
    "c++", "c#", "go", "rust", "scala", "r", "matlab", "tableau", "power bi",
    "excel", "agile", "scrum", "linux", "bash", "spark", "hadoop", "kafka",
]

EDUCATION_KEYWORDS = [
    "bachelor", "master", "phd", "doctorate", "b.sc", "m.sc", "b.tech", "m.tech",
    "b.e", "m.e", "mba", "b.com", "m.com", "associate", "diploma", "degree",
    "university", "college", "institute", "school",
]


def extract_text_from_pdf(file_path: str) -> str:
    """Extract raw text from a PDF file."""
    if not pdf_extract_text:
        return ""
    try:
        return pdf_extract_text(file_path) or ""
    except Exception as e:
        logger.error(f"PDF extraction error for {file_path}: {e}")
        return ""


def extract_text_from_docx(file_path: str) -> str:
    """Extract raw text from a DOCX file."""
    if not Document:
        return ""
    try:
        doc = Document(file_path)
        return "\n".join([para.text for para in doc.paragraphs])
    except Exception as e:
        logger.error(f"DOCX extraction error for {file_path}: {e}")
        return ""


def extract_text(file_path: str) -> str:
    """Route to correct extractor based on file extension."""
    ext = Path(file_path).suffix.lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_path)
    elif ext in (".docx", ".doc"):
        return extract_text_from_docx(file_path)
    return ""


def extract_email(text: str) -> Optional[str]:
    """Extract first email address found in text."""
    pattern = r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}"
    match = re.search(pattern, text)
    return match.group(0) if match else None


def extract_phone(text: str) -> Optional[str]:
    """Extract first phone number found in text."""
    pattern = r"(\+?\d[\d\s\-().]{7,}\d)"
    match = re.search(pattern, text)
    return match.group(0).strip() if match else None


def extract_name(text: str) -> Optional[str]:
    """Use spaCy NER to extract the first PERSON entity as candidate name."""
    if not nlp:
        return None
    # Only process first 500 chars — name is usually at the top
    doc = nlp(text[:500])
    for ent in doc.ents:
        if ent.label_ == "PERSON":
            return ent.text.strip()
    return None


def extract_skills(text: str) -> List[str]:
    """Match skills from text against known skills keyword list."""
    text_lower = text.lower()
    found = [skill for skill in SKILLS_KEYWORDS if skill in text_lower]
    return list(set(found))


def extract_education(text: str) -> str:
    """Extract education-related sentences from text."""
    lines = text.split("\n")
    edu_lines = []
    for line in lines:
        line_lower = line.lower()
        if any(kw in line_lower for kw in EDUCATION_KEYWORDS):
            cleaned = line.strip()
            if cleaned:
                edu_lines.append(cleaned)
    return " | ".join(edu_lines[:5]) if edu_lines else ""


def extract_experience_years(text: str) -> float:
    """
    Estimate years of experience from text.
    Looks for patterns like '5 years', '3+ years experience', etc.
    """
    patterns = [
        r"(\d+\.?\d*)\s*\+?\s*years?\s+of\s+experience",
        r"(\d+\.?\d*)\s*\+?\s*years?\s+experience",
        r"experience\s+of\s+(\d+\.?\d*)\s*\+?\s*years?",
        r"(\d+\.?\d*)\s*\+?\s*yrs?\s+experience",
    ]
    for pattern in patterns:
        match = re.search(pattern, text.lower())
        if match:
            return float(match.group(1))
    return 0.0


def parse_resume(file_path: str) -> dict:
    """
    Full pipeline: extract text then parse all candidate fields.
    Returns a dict with all extracted candidate information.
    """
    text = extract_text(file_path)
    if not text:
        return {"error": "Could not extract text from file", "raw_text": ""}

    return {
        "raw_text": text,
        "name": extract_name(text),
        "email": extract_email(text),
        "phone": extract_phone(text),
        "skills": extract_skills(text),
        "education": extract_education(text),
        "experience_years": extract_experience_years(text),
    }
