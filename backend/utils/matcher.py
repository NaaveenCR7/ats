"""
Resume-to-Job matching engine.
Combines rule-based scoring (skills, experience, education)
with semantic similarity via Sentence Transformers.

Score weights:
  Skills match      → 40%
  Experience match  → 25%
  Education match   → 15%
  Semantic similarity → 20%
"""
import json
import logging
from typing import List, Optional

import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

logger = logging.getLogger(__name__)

# Lazy-load the sentence transformer to avoid slow startup
_model = None


def get_embedding_model():
    """Load Sentence Transformer model on first use."""
    global _model
    if _model is None:
        try:
            from sentence_transformers import SentenceTransformer
            _model = SentenceTransformer("all-MiniLM-L6-v2")
            logger.info("Sentence Transformer model loaded.")
        except Exception as e:
            logger.warning(f"Could not load Sentence Transformer: {e}")
            _model = None
    return _model


def compute_semantic_similarity(text1: str, text2: str) -> float:
    """
    Compute cosine similarity between two texts using sentence embeddings.
    Returns a float between 0 and 1.
    """
    model = get_embedding_model()
    if not model or not text1 or not text2:
        return 0.0
    try:
        embeddings = model.encode([text1[:2000], text2[:2000]])
        sim = cosine_similarity([embeddings[0]], [embeddings[1]])[0][0]
        return float(np.clip(sim, 0, 1))
    except Exception as e:
        logger.error(f"Semantic similarity error: {e}")
        return 0.0


def compute_skill_score(candidate_skills: List[str], required_skills: List[str]) -> float:
    """
    Fraction of required skills present in candidate skills.
    Returns 0–100.
    """
    if not required_skills:
        return 50.0  # neutral if no skills specified
    candidate_lower = {s.lower() for s in candidate_skills}
    required_lower = [s.lower() for s in required_skills]
    matched = sum(1 for s in required_lower if s in candidate_lower)
    return round((matched / len(required_lower)) * 100, 2)


def compute_experience_score(candidate_years: float, min_years: float) -> float:
    """
    Score based on how candidate experience compares to minimum required.
    Returns 0–100.
    """
    if min_years <= 0:
        return 100.0
    if candidate_years >= min_years:
        # Cap bonus at 20% over requirement
        bonus = min((candidate_years - min_years) / min_years, 0.2) * 20
        return min(100.0, 100.0 + bonus)
    # Partial credit for partial experience
    return round((candidate_years / min_years) * 100, 2)


def compute_education_score(candidate_education: str) -> float:
    """
    Simple rule-based education scoring.
    PhD → 100, Master → 85, Bachelor → 70, Diploma → 50, else → 30
    """
    edu_lower = (candidate_education or "").lower()
    if any(k in edu_lower for k in ["phd", "doctorate", "ph.d"]):
        return 100.0
    if any(k in edu_lower for k in ["master", "m.sc", "m.tech", "mba", "m.e"]):
        return 85.0
    if any(k in edu_lower for k in ["bachelor", "b.sc", "b.tech", "b.e", "b.com"]):
        return 70.0
    if any(k in edu_lower for k in ["diploma", "associate"]):
        return 50.0
    return 30.0


def compute_final_score(
    skill_score: float,
    experience_score: float,
    education_score: float,
    semantic_score: float,
) -> float:
    """
    Weighted combination of all sub-scores.
    Weights: skills 40%, experience 25%, education 15%, semantic 20%
    """
    final = (
        skill_score * 0.40
        + min(experience_score, 100) * 0.25
        + education_score * 0.15
        + semantic_score * 100 * 0.20
    )
    return round(min(final, 100), 2)


def match_candidate(
    candidate: dict,
    job: dict,
    resume_text: str,
) -> dict:
    """
    Score a single candidate against a job description.

    Args:
        candidate: dict with skills, experience_years, education fields
        job: dict with required_skills, min_experience, job_description fields
        resume_text: raw resume text for semantic comparison

    Returns:
        dict with all sub-scores and final_score
    """
    # Parse skills from JSON string if needed
    candidate_skills = candidate.get("skills", [])
    if isinstance(candidate_skills, str):
        try:
            candidate_skills = json.loads(candidate_skills)
        except Exception:
            candidate_skills = []

    required_skills = job.get("required_skills", [])
    if isinstance(required_skills, str):
        try:
            required_skills = json.loads(required_skills)
        except Exception:
            required_skills = [s.strip() for s in required_skills.split(",") if s.strip()]

    skill_score = compute_skill_score(candidate_skills, required_skills)
    experience_score = compute_experience_score(
        float(candidate.get("experience_years", 0)),
        float(job.get("min_experience", 0)),
    )
    education_score = compute_education_score(candidate.get("education", ""))
    semantic_score = compute_semantic_similarity(
        resume_text,
        job.get("job_description", ""),
    )
    final_score = compute_final_score(
        skill_score, experience_score, education_score, semantic_score
    )

    return {
        "skill_score": skill_score,
        "experience_score": min(experience_score, 100),
        "education_score": education_score,
        "semantic_score": round(semantic_score * 100, 2),
        "final_score": final_score,
    }
