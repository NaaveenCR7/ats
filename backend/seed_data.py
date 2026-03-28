"""
Seed the database with sample job descriptions and candidates for testing.
Usage: python seed_data.py
"""
import json
from models.database import SessionLocal, engine
from models.models import Base, Candidate, JobDescription

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# Sample job descriptions
jobs = [
    {
        "job_title": "Python Backend Developer",
        "job_description": (
            "We are looking for a Python Backend Developer responsible for building scalable "
            "backend systems and APIs. The candidate should have experience in FastAPI or Django, "
            "database design, and RESTful API development. Knowledge of Docker and cloud deployment is a plus."
        ),
        "required_skills": json.dumps(["python", "fastapi", "rest api", "postgresql", "docker"]),
        "min_experience": 2.0,
    },
    {
        "job_title": "React.js Developer",
        "job_description": (
            "We are looking for a React developer to build responsive user interfaces. "
            "The candidate should have experience in React hooks, API integration, "
            "and modern UI frameworks."
        ),
        "required_skills": json.dumps(["react", "javascript", "html", "css", "rest api"]),
        "min_experience": 1.0,
    },
    {
        "job_title": "Full Stack Developer",
        "job_description": (
            "The candidate will develop both frontend and backend components of web applications. "
            "Experience with REST APIs, databases, and modern JavaScript frameworks is required."
        ),
        "required_skills": json.dumps(["react", "node.js", "python", "mongodb", "rest api"]),
        "min_experience": 3.0,
    },
    {
        "job_title": "Data Scientist",
        "job_description": (
            "We are looking for a data scientist who can analyze datasets, build predictive models, "
            "and extract insights from data using machine learning techniques."
        ),
        "required_skills": json.dumps(["python", "machine learning", "pandas", "numpy", "scikit-learn"]),
        "min_experience": 2.0,
    },
    {
        "job_title": "Machine Learning Engineer",
        "job_description": (
            "The ML engineer will build machine learning pipelines, train models, "
            "and deploy AI solutions into production environments."
        ),
        "required_skills": json.dumps(["python", "tensorflow", "pytorch", "nlp", "deep learning"]),
        "min_experience": 2.0,
    },
    {
        "job_title": "DevOps Engineer",
        "job_description": (
            "The DevOps engineer will automate deployments, manage infrastructure, "
            "and ensure continuous integration and delivery pipelines."
        ),
        "required_skills": json.dumps(["docker", "kubernetes", "aws", "ci/cd", "linux"]),
        "min_experience": 2.0,
    },
    {
        "job_title": "Software Engineer",
        "job_description": (
            "We are looking for a software engineer to design and develop scalable applications "
            "and collaborate with cross-functional teams."
        ),
        "required_skills": json.dumps(["java", "spring", "rest api", "mysql"]),
        "min_experience": 1.0,
    },
    {
        "job_title": "Data Analyst",
        "job_description": (
            "The data analyst will collect, process, and analyze data to help organizations "
            "make informed business decisions."
        ),
        "required_skills": json.dumps(["sql", "excel", "power bi", "python"]),
        "min_experience": 1.0,
    },
    {
        "job_title": "AI Engineer",
        "job_description": (
            "The AI engineer will design and implement AI models for automation, "
            "text analysis, and predictive systems."
        ),
        "required_skills": json.dumps(["python", "nlp", "deep learning", "machine learning"]),
        "min_experience": 3.0,
    },
    {
        "job_title": "Cybersecurity Analyst",
        "job_description": (
            "The cybersecurity analyst will monitor systems, identify vulnerabilities, "
            "and protect company infrastructure from cyber threats."
        ),
        "required_skills": json.dumps(["linux", "bash"]),
        "min_experience": 2.0,
    },
]

# Sample candidates
candidates = [
    {
        "name": "Alice Johnson",
        "email": "alice@example.com",
        "phone": "+1-555-0101",
        "experience_years": 5.0,
        "education": "Master of Science in Computer Science | State University",
        "skills": json.dumps(["python", "fastapi", "postgresql", "docker", "git", "rest api"]),
    },
    {
        "name": "Bob Smith",
        "email": "bob@example.com",
        "phone": "+1-555-0102",
        "experience_years": 3.0,
        "education": "Bachelor of Technology in Software Engineering | Tech Institute",
        "skills": json.dumps(["python", "django", "mysql", "git", "javascript"]),
    },
    {
        "name": "Carol White",
        "email": "carol@example.com",
        "phone": "+1-555-0103",
        "experience_years": 6.0,
        "education": "PhD in Artificial Intelligence | Research University",
        "skills": json.dumps(["python", "machine learning", "tensorflow", "pytorch", "nlp", "aws", "docker"]),
    },
    {
        "name": "David Lee",
        "email": "david@example.com",
        "phone": "+1-555-0104",
        "experience_years": 2.0,
        "education": "Bachelor of Science in Computer Science | City College",
        "skills": json.dumps(["python", "fastapi", "postgresql", "git"]),
    },
]

print("Seeding job descriptions...")
for j in jobs:
    existing = db.query(JobDescription).filter(JobDescription.job_title == j["job_title"]).first()
    if not existing:
        db.add(JobDescription(**j))

print("Seeding candidates...")
for c in candidates:
    existing = db.query(Candidate).filter(Candidate.email == c["email"]).first()
    if not existing:
        db.add(Candidate(**c))

db.commit()
db.close()
print("Seed data inserted successfully.")
