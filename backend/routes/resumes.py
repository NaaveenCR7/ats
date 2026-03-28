"""
Resume upload and retrieval routes.
POST /upload-resumes  — upload multiple PDF/DOCX files, parse, and store
GET  /candidates      — list all candidates with optional filters
GET  /candidates/{id} — get single candidate detail
"""
import json
import os
import shutil
import logging
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, File, UploadFile, HTTPException, Depends, Query
from sqlalchemy.orm import Session

from models.database import get_db, settings
from models.models import Candidate, Resume
from utils.resume_parser import parse_resume

router = APIRouter()
logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}
MAX_BYTES = settings.MAX_FILE_SIZE_MB * 1024 * 1024


def validate_file(file: UploadFile):
    """Validate file extension and size."""
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File '{file.filename}' has unsupported format. Use PDF or DOCX.",
        )


@router.post("/upload-resumes")
async def upload_resumes(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    """
    Upload one or more resume files.
    Parses each file and stores candidate info in the database.
    """
    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)

    results = []
    for file in files:
        validate_file(file)
        try:
            # Save file to disk
            dest = upload_dir / file.filename
            # Avoid overwriting — append suffix if exists
            counter = 1
            while dest.exists():
                stem = Path(file.filename).stem
                ext = Path(file.filename).suffix
                dest = upload_dir / f"{stem}_{counter}{ext}"
                counter += 1

            with open(dest, "wb") as f:
                content = await file.read()
                if len(content) > MAX_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail=f"File '{file.filename}' exceeds {settings.MAX_FILE_SIZE_MB}MB limit.",
                    )
                f.write(content)

            # Parse resume
            parsed = parse_resume(str(dest))

            # Upsert candidate by email (avoid duplicates)
            candidate = None
            if parsed.get("email"):
                candidate = db.query(Candidate).filter(
                    Candidate.email == parsed["email"]
                ).first()

            if not candidate:
                candidate = Candidate(
                    name=parsed.get("name"),
                    email=parsed.get("email"),
                    phone=parsed.get("phone"),
                    experience_years=parsed.get("experience_years", 0),
                    education=parsed.get("education"),
                    skills=json.dumps(parsed.get("skills", [])),
                )
                db.add(candidate)
                db.flush()
            else:
                # Update existing candidate with fresh data
                candidate.name = parsed.get("name") or candidate.name
                candidate.phone = parsed.get("phone") or candidate.phone
                candidate.experience_years = parsed.get("experience_years", 0) or candidate.experience_years
                candidate.education = parsed.get("education") or candidate.education
                candidate.skills = json.dumps(parsed.get("skills", []))

            # Store resume record
            resume_record = Resume(
                candidate_id=candidate.id,
                file_path=str(dest),
                original_filename=file.filename,
                extracted_text=parsed.get("raw_text", ""),
            )
            db.add(resume_record)
            db.commit()
            db.refresh(candidate)

            results.append({
                "filename": file.filename,
                "candidate_id": candidate.id,
                "name": candidate.name,
                "email": candidate.email,
                "skills": parsed.get("skills", []),
                "experience_years": candidate.experience_years,
                "status": "success",
            })

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error processing {file.filename}: {e}")
            db.rollback()
            results.append({
                "filename": file.filename,
                "status": "error",
                "detail": str(e),
            })

    return {"uploaded": len(results), "results": results}


@router.get("/candidates")
def list_candidates(
    search: Optional[str] = Query(None, description="Search by name or email"),
    skills: Optional[str] = Query(None, description="Comma-separated skills filter"),
    min_experience: Optional[float] = Query(None),
    education: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    """List all candidates with optional search and filters."""
    query = db.query(Candidate)

    if search:
        query = query.filter(
            (Candidate.name.ilike(f"%{search}%")) |
            (Candidate.email.ilike(f"%{search}%"))
        )
    if min_experience is not None:
        query = query.filter(Candidate.experience_years >= min_experience)
    if education:
        query = query.filter(Candidate.education.ilike(f"%{education}%"))

    candidates = query.all()

    # Filter by skills in Python (JSON stored as string)
    if skills:
        skill_list = [s.strip().lower() for s in skills.split(",")]
        filtered = []
        for c in candidates:
            c_skills = json.loads(c.skills or "[]")
            c_skills_lower = [s.lower() for s in c_skills]
            if any(sk in c_skills_lower for sk in skill_list):
                filtered.append(c)
        candidates = filtered

    return [
        {
            "id": c.id,
            "name": c.name,
            "email": c.email,
            "phone": c.phone,
            "experience_years": c.experience_years,
            "education": c.education,
            "skills": json.loads(c.skills or "[]"),
        }
        for c in candidates
    ]


@router.get("/candidates/{candidate_id}")
def get_candidate(candidate_id: int, db: Session = Depends(get_db)):
    """Get full details for a single candidate."""
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    resumes = db.query(Resume).filter(Resume.candidate_id == candidate_id).all()

    return {
        "id": candidate.id,
        "name": candidate.name,
        "email": candidate.email,
        "phone": candidate.phone,
        "experience_years": candidate.experience_years,
        "education": candidate.education,
        "skills": json.loads(candidate.skills or "[]"),
        "resumes": [
            {
                "id": r.id,
                "original_filename": r.original_filename,
                "file_path": r.file_path,
            }
            for r in resumes
        ],
    }
