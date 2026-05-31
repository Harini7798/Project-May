# AI Placement Preparation Portal

A full-stack placement preparation platform with aptitude practice, coding tracker, AI resume analysis, interview preparation, and readiness analytics.

## Tech Stack
- Frontend: React + Vite
- Backend: Flask + SQLAlchemy
- Database: MySQL (or SQLite for local fallback)
- Auth: JWT
- AI: OpenAI-compatible API

## Project Structure
```
/frontend
  /src/components
  /src/pages
  /src/services
  /src/hooks
  /src/utils
/backend
  /routes
  /models
  /services
  /utils
  /config
/database
/docs
```

## Setup

### 1) Backend
```bash
cd /tmp/workspace/Harini7798/Project-May/backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

Optional sample data:
```bash
python seed_data.py
```

### 2) Frontend
```bash
cd /tmp/workspace/Harini7798/Project-May/frontend
cp .env.example .env
npm install
npm run dev
```

## Database
- Use `database/schema.sql` to create schema in MySQL.
- Use `database/sample_data.sql` for seed data.

## Key Features Implemented
- JWT authentication, registration/login, profile management
- Protected frontend routes
- Dashboard with readiness score and progress cards
- Aptitude module with categories, difficulty, attempts, history
- Coding tracker with platform/topic/difficulty, filtering, streak stats
- Resume PDF upload, text extraction, AI/fallback analysis, score history
- AI interview question generation by role and question type
- Question bank search/filter, bookmarks, completion tracking
- Weekly/monthly analytics endpoint
- Admin APIs for users/questions/stats

## API Docs
See: `/tmp/workspace/Harini7798/Project-May/docs/API_DOCUMENTATION.md`
