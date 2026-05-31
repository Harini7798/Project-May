from datetime import datetime, timedelta

from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from models import AptitudeAttempt, CodingProgress, ResumeAnalysis
from services.readiness_service import ReadinessService

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


@analytics_bp.get("/reports")
@jwt_required()
def reports():
    user_id = int(get_jwt_identity())
    now = datetime.utcnow()
    week_start = now - timedelta(days=7)
    month_start = now - timedelta(days=30)

    weekly_aptitude_attempts = AptitudeAttempt.query.filter(
        AptitudeAttempt.user_id == user_id,
        AptitudeAttempt.created_at >= week_start,
    ).count()
    monthly_coding = CodingProgress.query.filter(
        CodingProgress.user_id == user_id,
        CodingProgress.created_at >= month_start,
    ).count()
    monthly_resume = ResumeAnalysis.query.filter(
        ResumeAnalysis.user_id == user_id,
        ResumeAnalysis.created_at >= month_start,
    ).count()

    return jsonify(
        {
            "weekly": {
                "aptitude_attempts": weekly_aptitude_attempts,
                "readiness_score": ReadinessService.calculate_user_scores(user_id)["readiness_score"],
            },
            "monthly": {
                "coding_questions_solved": monthly_coding,
                "resume_analyses": monthly_resume,
            },
        }
    )
