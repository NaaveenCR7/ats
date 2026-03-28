"""
Run this once to create all database tables.
Usage: python init_db.py
"""
from models.database import engine
from models.models import Base

print("Creating database tables...")
Base.metadata.create_all(bind=engine)
print("Done. Tables created successfully.")
