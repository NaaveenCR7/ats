"""
Resume matching and ranking routes.
POST /match-resumes   — score all candidates against a job, return top 10
GET  /rankings/{job_id} — get stored rankings for a job
GET  /export/{job_id}   — export top candidates as CSV/Excel
"""
import json
import logging
from io import BytesIO
from typing import Optional

import pandas as pd
from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from models.database import get_db
from models.models import Candidate, Resume, JobDescription, Score
from utils.matcher import match_candidate

router = APIRouter()
logger = logging.getLogger(__name__)


class MatchRequest(BaseModel):
    job_id: int
    top_n: int = 10


@router.post("/match-resumes")
def match_resumes(payload: MatchRequest, db: Session = Depends(get_db)):
    """
    Score all candidates against the specified job description.
    Stores scores in DB and returns top N ranked candidates.
    """
    job = db.query(JobDescription).filter(JobDescription.id == payload.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    job_dict = {
        "required_skills": json.loads(job.required_skills or "[]"),
        "min_experience": job.min_experience,
        "job_description": job.job_description,
    }

    candidates = db.query(Candidate).all()
    if not candidates:
        return {"job_id": payload.job_id, "ranked_candidates": [], "total": 0}

    ranked = []
    for candidate in candidates:
        # Get latest resume text for semantic matching
        resume = (
            db.query(Resume)
            .filter(Resume.candidate_id == candidate.id)
            .order_by(Resume.created_at.desc())
            .first()
        )
        resume_text = resume.extracted_text if resume else ""

        candidate_dict = {
            "skills": json.loads(candidate.skills or "[]"),
            "experience_years": candidate.experience_years,
            "education": candidate.education or "",
        }

        scores = match_candidate(candidate_dict, job_dict, resume_text)

        # Upsert score record
        existing_score = (
            db.query(Score)
            .filter(Score.candidate_id == candidate.id, Score.job_id == job.id)
            .first()
        )
        if existing_score:
            existing_score.skill_score = scores["skill_score"]
            existing_score.experience_score = scores["experience_score"]
            existing_score.education_score = scores["education_score"]
            existing_score.semantic_score = scores["semantic_score"]
            existing_score.final_score = scores["final_score"]
        else:
            score_record = Score(
                candidate_id=candidate.id,
                job_id=job.id,
                skill_score=scores["skill_score"],
                experience_score=scores["experience_score"],
                education_score=scores["education_score"],
                semantic_score=scores["semantic_score"],
                final_score=scores["final_score"],
            )
            db.add(score_record)

        ranked.append({
            "candidate_id": candidate.id,
            "name": candidate.name,
            "email": candidate.email,
            "phone": candidate.phone,
            "experience_years": candidate.experience_years,
            "education": candidate.education,
            "skills": json.loads(candidate.skills or "[]"),
            **scores,
        })

    db.commit()

    # Sort by final_score descending, return top N
    ranked.sort(key=lambda x: x["final_score"], reverse=True)
    top = ranked[: payload.top_n]

    # Add rank position
    for i, item in enumerate(top, start=1):
        item["rank"] = i

    return {
        "job_id": payload.job_id,
        "job_title": job.job_title,
        "total_candidates": len(candidates),
        "ranked_candidates": top,
    }


@router.get("/rankings/{job_id}")
def get_rankings(job_id: int, top_n: int = Query(10), db: Session = Depends(get_db)):
    """Retrieve stored rankings for a job from the database."""
    job = db.query(JobDescription).filter(JobDescription.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    scores = (
        db.query(Score)
        .filter(Score.job_id == job_id)
        .order_by(Score.final_score.desc())
        .limit(top_n)
        .all()
    )

    result = []
    for i, s in enumerate(scores, start=1):
        c = s.candidate
        result.append({
            "rank": i,
            "candidate_id": c.id,
            "name": c.name,
            "email": c.email,
            "experience_years": c.experience_years,
            "education": c.education,
            "skills": json.loads(c.skills or "[]"),
            "skill_score": s.skill_score,
            "experience_score": s.experience_score,
            "education_score": s.education_score,
            "semantic_score": s.semantic_score,
            "final_score": s.final_score,
        })

    return {
        "job_id": job_id,
        "job_title": job.job_title,
        "ranked_candidates": result,
    }


@router.get("/export/{job_id}")
def export_candidates(
    job_id: int,
    format: str = Query("csv", regex="^(csv|excel)$"),
    top_n: int = Query(10),
    db: Session = Depends(get_db),
):
    """Export top ranked candidates for a job as CSV or Excel."""
    job = db.query(JobDescription).filter(JobDescription.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    scores = (
        db.query(Score)
        .filter(Score.job_id == job_id)
        .order_by(Score.final_score.desc())
        .limit(top_n)
        .all()
    )

    rows = []
    for i, s in enumerate(scores, start=1):
        c = s.candidate
        rows.append({
            "Rank": i,
            "Name": c.name,
            "Email": c.email,
            "Phone": c.phone,
            "Experience (Years)": c.experience_years,
            "Education": c.education,
            "Skills": ", ".join(json.loads(c.skills or "[]")),
            "Skill Score": s.skill_score,
            "Experience Score": s.experience_score,
            "Education Score": s.education_score,
            "Semantic Score": s.semantic_score,
            "Final Score": s.final_score,
        })

    df = pd.DataFrame(rows)
    output = BytesIO()

    if format == "excel":
        df.to_excel(output, index=False, engine="openpyxl")
        output.seek(0)
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=candidates_job_{job_id}.xlsx"},
        )
    else:
        df.to_csv(output, index=False)
        output.seek(0)
        return StreamingResponse(
            output,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=candidates_job_{job_id}.csv"},
        )
