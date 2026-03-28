"""
ATS (Applicant Tracking System) — FastAPI Backend
Run: uvicorn main:app --reload
Docs: http://localhost:8000/docs
"""
import logging
import os
import traceback
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

from models.database import engine, settings
from models.models import Base
from routes import resumes, jobs, matching

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

# Create all DB tables on startup
Base.metadata.create_all(bind=engine)

# Ensure upload directory exists
Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)

app = FastAPI(
    title="ATS — AI Resume Filtration System",
    description="Automatically parse, analyze, and rank resumes against job descriptions.",
    version="1.0.0",
)

# Allow React dev server (port 3000) and production builds
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploaded files as static only if directory exists
if os.path.exists(settings.UPLOAD_DIR):
    app.mount("/files", StaticFiles(directory=settings.UPLOAD_DIR), name="files")

# Register routers
app.include_router(resumes.router, tags=["Resumes"])
app.include_router(jobs.router, tags=["Jobs"])
app.include_router(matching.router, tags=["Matching"])


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Return the real error detail instead of a blank 500."""
    tb = traceback.format_exc()
    logger.error(f"Unhandled error on {request.method} {request.url}:\n{tb}")
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "type": type(exc).__name__},
    )


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "ATS API is running. Visit /docs for API reference."}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
