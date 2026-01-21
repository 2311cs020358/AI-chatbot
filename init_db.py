#!/usr/bin/env python
"""
Initialize the database for AI Chatbot.
Run this script once before running the application for the first time.
"""

from app import app, db
import os

def init_database():
    """Create all database tables."""
    with app.app_context():
        print("Creating database tables...")
        db.create_all()
        print("✓ Database initialized successfully!")
        print(f"✓ Database file location: {os.path.abspath('chatbot.db')}")

if __name__ == '__main__':
    try:
        init_database()
    except Exception as e:
        print(f"✗ Error initializing database: {e}")
        exit(1)
