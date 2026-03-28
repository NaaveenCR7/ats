"""
Job description routes.
POST /job-description  — create a new job posting
GET  /job-descriptions — list all job postings
GET  /job-descriptions/{id} — get single job
"""
import json
import logging
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from models.database import get_db
from models.models import JobDescription

router = APIRouter()
logger = logging.getLogger(__name__)


class JobDescriptionCreate(BaseModel):
    job_title: str
    job_description: str
    required_skills: List[str] = []
    min_experience: float = 0


@router.post("/job-description", status_code=201)
def create_job_description(
    payload: JobDescriptionCreate,
    db: Session = Depends(get_db),
):
    """Store a new job description."""
    job = JobDescription(
        job_title=payload.job_title,
        job_description=payload.job_description,
        required_skills=json.dumps(payload.required_skills),
        min_experience=payload.min_experience,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    return {
        "id": job.id,
        "job_title": job.job_title,
        "required_skills": payload.required_skills,
        "min_experience": job.min_experience,
        "message": "Job description created successfully",
    }


@router.get("/job-descriptions")
def list_job_descriptions(db: Session = Depends(get_db)):
    """List all job descriptions."""
    jobs = db.query(JobDescription).order_by(JobDescription.created_at.desc()).all()
    return [
        {
            "id": j.id,
            "job_title": j.job_title,
            "job_description": j.job_description[:200] + "..." if len(j.job_description) > 200 else j.job_description,
            "required_skills": json.loads(j.required_skills or "[]"),
            "min_experience": j.min_experience,
            "created_at": j.created_at,
        }
        for j in jobs
    ]


@router.get("/job-descriptions/{job_id}")
def get_job_description(job_id: int, db: Session = Depends(get_db)):
    """Get a single job description by ID."""
    job = db.query(JobDescription).filter(JobDescription.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")
    return {
        "id": job.id,
        "job_title": job.job_title,
        "job_description": job.job_description,
        "required_skills": json.loads(job.required_skills or "[]"),
        "min_experience": job.min_experience,
        "created_at": job.created_at,
    }
