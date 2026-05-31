# API Documentation

Base URL: `/api`

## Auth
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/profile` (JWT)
- `PUT /auth/profile` (JWT)

## Dashboard & Analytics
- `GET /dashboard/` (JWT)
- `GET /analytics/reports` (JWT)

## Aptitude
- `GET /aptitude/questions?category=&difficulty=` (JWT)
- `POST /aptitude/attempt` (JWT)
- `GET /aptitude/history` (JWT)

## Coding
- `POST /coding/progress` (JWT)
- `GET /coding/progress` (JWT)
- `GET /coding/stats` (JWT)
- `GET /coding/questions` (JWT)

## Resume Analyzer
- `POST /resume/analyze` (JWT, multipart/form-data with `resume` PDF)
- `GET /resume/history` (JWT)

## Interview
- `POST /interview/generate` (JWT)
- `GET /interview/questions` (JWT)
- `POST /interview/bookmarks` (JWT)
- `PATCH /interview/bookmarks/<bookmark_id>` (JWT)
- `GET /interview/bookmarks` (JWT)

## Admin
- `GET /admin/users` (JWT admin)
- `POST /admin/aptitude-questions` (JWT admin)
- `POST /admin/interview-questions` (JWT admin)
- `GET /admin/stats` (JWT admin)
