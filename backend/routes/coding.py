from datetime import datetime, timedelta

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from sqlalchemy import and_

from config.extensions import db
from models import CodingProgress, CodingQuestion

coding_bp = Blueprint("coding", __name__, url_prefix="/api/coding")


@coding_bp.post("/progress")
@jwt_required()
def add_progress():
    data = request.get_json() or {}
    required = ["question_title", "platform", "difficulty", "topic", "solved_on"]
    if any(not data.get(field) for field in required):
        return jsonify({"message": "All fields are required"}), 400

    progress = CodingProgress(
        user_id=int(get_jwt_identity()),
        question_title=data["question_title"].strip(),
        platform=data["platform"],
        difficulty=data["difficulty"],
        topic=data["topic"],
        solved_on=datetime.strptime(data["solved_on"], "%Y-%m-%d").date(),
    )
    db.session.add(progress)
    db.session.commit()
    return jsonify({"message": "Coding progress saved"}), 201


@coding_bp.get("/progress")
@jwt_required()
def list_progress():
    user_id = int(get_jwt_identity())
    query = CodingProgress.query.filter_by(user_id=user_id)

    platform = request.args.get("platform")
    topic = request.args.get("topic")
    difficulty = request.args.get("difficulty")
    search = request.args.get("search")

    if platform:
        query = query.filter_by(platform=platform)
    if topic:
        query = query.filter_by(topic=topic)
    if difficulty:
        query = query.filter_by(difficulty=difficulty)
    if search:
        query = query.filter(CodingProgress.question_title.ilike(f"%{search}%"))

    rows = query.order_by(CodingProgress.solved_on.desc()).limit(200).all()
    return jsonify(
        [
            {
                "id": r.id,
                "question_title": r.question_title,
                "platform": r.platform,
                "difficulty": r.difficulty,
                "topic": r.topic,
                "solved_on": r.solved_on.isoformat(),
            }
            for r in rows
        ]
    )


@coding_bp.get("/stats")
@jwt_required()
def stats():
    user_id = int(get_jwt_identity())
    records = CodingProgress.query.filter_by(user_id=user_id).all()

    by_difficulty = {"Easy": 0, "Medium": 0, "Hard": 0}
    by_topic = {}
    for row in records:
        by_difficulty[row.difficulty] = by_difficulty.get(row.difficulty, 0) + 1
        by_topic[row.topic] = by_topic.get(row.topic, 0) + 1

    streak = 0
    if records:
        solved_dates = {r.solved_on for r in records}
        cursor = datetime.utcnow().date()
        while cursor in solved_dates:
            streak += 1
            cursor -= timedelta(days=1)

    return jsonify(
        {
            "total_solved": len(records),
            "coding_streak": streak,
            "by_difficulty": by_difficulty,
            "by_topic": by_topic,
        }
    )


@coding_bp.get("/questions")
@jwt_required()
def question_bank():
    rows = CodingQuestion.query.order_by(CodingQuestion.created_at.desc()).limit(200).all()
    return jsonify(
        [
            {
                "id": r.id,
                "title": r.title,
                "platform": r.platform,
                "difficulty": r.difficulty,
                "topic": r.topic,
            }
            for r in rows
        ]
    )
