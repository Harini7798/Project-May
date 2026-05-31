from sqlalchemy import func

from config.extensions import db
from models import AptitudeAttempt, Bookmark, CodingProgress, ResumeAnalysis


class ReadinessService:
    @staticmethod
    def calculate_user_scores(user_id):
        aptitude_avg = db.session.query(func.avg(AptitudeAttempt.score)).filter_by(user_id=user_id).scalar() or 0
        coding_count = db.session.query(func.count(CodingProgress.id)).filter_by(user_id=user_id).scalar() or 0
        resume_latest = (
            ResumeAnalysis.query.filter_by(user_id=user_id)
            .order_by(ResumeAnalysis.created_at.desc())
            .first()
        )
        resume_score = resume_latest.score if resume_latest else 0

        completed_bookmarks = Bookmark.query.filter_by(user_id=user_id, completed=True).count()
        total_bookmarks = Bookmark.query.filter_by(user_id=user_id).count()
        interview_score = (completed_bookmarks / total_bookmarks * 100) if total_bookmarks else 0

        coding_score = min(100, coding_count * 2)
        readiness = (aptitude_avg * 0.3) + (coding_score * 0.3) + (resume_score * 0.2) + (interview_score * 0.2)

        return {
            "readiness_score": round(readiness, 2),
            "aptitude_score": round(float(aptitude_avg), 2),
            "coding_score": round(float(coding_score), 2),
            "resume_score": round(float(resume_score), 2),
            "interview_score": round(float(interview_score), 2),
        }
