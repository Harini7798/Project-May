from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from config.extensions import db
from models import AptitudeQuestion, InterviewQuestion, User
from utils.decorators import admin_required

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/users")
@jwt_required()
def users():
    denied = admin_required()
    if denied:
        return denied

    rows = User.query.all()
    return jsonify(
        [
            {"id": user.id, "name": user.name, "email": user.email, "role": user.role}
            for user in rows
        ]
    )


@admin_bp.post("/aptitude-questions")
@jwt_required()
def add_aptitude_question():
    denied = admin_required()
    if denied:
        return denied

    data = request.get_json() or {}
    row = AptitudeQuestion(**data)
    db.session.add(row)
    db.session.commit()
    return jsonify({"message": "Aptitude question added", "id": row.id}), 201


@admin_bp.post("/interview-questions")
@jwt_required()
def add_interview_question():
    denied = admin_required()
    if denied:
        return denied

    data = request.get_json() or {}
    row = InterviewQuestion(source="preloaded", **data)
    db.session.add(row)
    db.session.commit()
    return jsonify({"message": "Interview question added", "id": row.id}), 201


@admin_bp.get("/stats")
@jwt_required()
def stats():
    denied = admin_required()
    if denied:
        return denied

    return jsonify(
        {
            "total_users": User.query.count(),
            "total_aptitude_questions": AptitudeQuestion.query.count(),
            "total_interview_questions": InterviewQuestion.query.count(),
            "categories": {
                "aptitude": ["Quantitative", "Logical Reasoning", "Verbal Ability"],
                "roles": [
                    "Software Engineer",
                    "Data Analyst",
                    "Data Scientist",
                    "Full Stack Developer",
                    "Frontend Developer",
                ],
            },
        }
    )
