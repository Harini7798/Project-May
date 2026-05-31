from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from config.extensions import db
from models import DashboardStatistic
from services.readiness_service import ReadinessService

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


@dashboard_bp.get("/")
@jwt_required()
def dashboard_data():
    user_id = int(get_jwt_identity())
    scores = ReadinessService.calculate_user_scores(user_id)

    stat = DashboardStatistic.query.filter_by(user_id=user_id).first()
    if not stat:
        stat = DashboardStatistic(user_id=user_id, **scores)
        db.session.add(stat)
    else:
        stat.readiness_score = scores["readiness_score"]
        stat.aptitude_score = scores["aptitude_score"]
        stat.coding_score = scores["coding_score"]
        stat.resume_score = scores["resume_score"]
        stat.interview_score = scores["interview_score"]

    db.session.commit()
    return jsonify(scores)
