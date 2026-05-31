from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from config.extensions import db
from models import Bookmark, InterviewQuestion
from services.ai_service import AIService

interview_bp = Blueprint("interview", __name__, url_prefix="/api/interview")


@interview_bp.post("/generate")
@jwt_required()
def generate_questions():
    data = request.get_json() or {}
    role = data.get("role")
    if not role:
        return jsonify({"message": "role is required"}), 400

    generated = AIService.generate_interview_questions(role)
    created = []
    for question in generated.get("technical_questions", []):
        row = InterviewQuestion(role=role, question_type="technical", question=question, source="ai")
        db.session.add(row)
        created.append(row)
    for question in generated.get("hr_questions", []):
        row = InterviewQuestion(role=role, question_type="hr", question=question, source="ai")
        db.session.add(row)
        created.append(row)

    db.session.commit()
    return jsonify({"generated": len(created)})


@interview_bp.get("/questions")
@jwt_required()
def list_questions():
    role = request.args.get("role")
    question_type = request.args.get("question_type")
    search = request.args.get("search")

    query = InterviewQuestion.query
    if role:
        query = query.filter_by(role=role)
    if question_type:
        query = query.filter_by(question_type=question_type)
    if search:
        query = query.filter(InterviewQuestion.question.ilike(f"%{search}%"))

    rows = query.order_by(InterviewQuestion.created_at.desc()).limit(200).all()
    return jsonify(
        [
            {
                "id": row.id,
                "role": row.role,
                "question_type": row.question_type,
                "question": row.question,
                "source": row.source,
            }
            for row in rows
        ]
    )


@interview_bp.post("/bookmarks")
@jwt_required()
def bookmark_question():
    data = request.get_json() or {}
    question_id = data.get("question_id")
    if not question_id:
        return jsonify({"message": "question_id is required"}), 400

    existing = Bookmark.query.filter_by(
        user_id=int(get_jwt_identity()), interview_question_id=question_id
    ).first()
    if existing:
        return jsonify({"message": "Question already bookmarked"}), 409

    bookmark = Bookmark(
        user_id=int(get_jwt_identity()),
        interview_question_id=question_id,
        completed=False,
    )
    db.session.add(bookmark)
    db.session.commit()
    return jsonify({"message": "Bookmarked"}), 201


@interview_bp.patch("/bookmarks/<int:bookmark_id>")
@jwt_required()
def update_bookmark(bookmark_id):
    bookmark = Bookmark.query.filter_by(id=bookmark_id, user_id=int(get_jwt_identity())).first_or_404()
    data = request.get_json() or {}
    bookmark.completed = bool(data.get("completed", bookmark.completed))
    db.session.commit()
    return jsonify({"message": "Bookmark updated"})


@interview_bp.get("/bookmarks")
@jwt_required()
def list_bookmarks():
    rows = (
        db.session.query(Bookmark, InterviewQuestion)
        .join(InterviewQuestion, Bookmark.interview_question_id == InterviewQuestion.id)
        .filter(Bookmark.user_id == int(get_jwt_identity()))
        .all()
    )
    return jsonify(
        [
            {
                "bookmark_id": bookmark.id,
                "completed": bookmark.completed,
                "question": {
                    "id": question.id,
                    "role": question.role,
                    "question_type": question.question_type,
                    "question": question.question,
                },
            }
            for bookmark, question in rows
        ]
    )
