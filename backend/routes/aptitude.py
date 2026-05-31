from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from config.extensions import db
from models import AptitudeAttempt, AptitudeQuestion

aptitude_bp = Blueprint("aptitude", __name__, url_prefix="/api/aptitude")


@aptitude_bp.get("/questions")
@jwt_required()
def get_questions():
    category = request.args.get("category")
    difficulty = request.args.get("difficulty")

    query = AptitudeQuestion.query
    if category:
        query = query.filter_by(category=category)
    if difficulty:
        query = query.filter_by(difficulty=difficulty)

    questions = query.limit(20).all()
    return jsonify(
        [
            {
                "id": q.id,
                "category": q.category,
                "difficulty": q.difficulty,
                "question": q.question,
                "options": {
                    "A": q.option_a,
                    "B": q.option_b,
                    "C": q.option_c,
                    "D": q.option_d,
                },
            }
            for q in questions
        ]
    )


@aptitude_bp.post("/attempt")
@jwt_required()
def submit_attempt():
    data = request.get_json() or {}
    category = data.get("category")
    difficulty = data.get("difficulty")
    answers = data.get("answers", {})
    time_taken_seconds = int(data.get("time_taken_seconds", 0))

    if not category or not difficulty:
        return jsonify({"message": "category and difficulty are required"}), 400

    questions = AptitudeQuestion.query.filter_by(category=category, difficulty=difficulty).all()
    if not questions:
        return jsonify({"message": "No questions found"}), 404

    correct = 0
    for question in questions:
        if answers.get(str(question.id)) == question.correct_option:
            correct += 1

    score = (correct / len(questions)) * 100
    attempt = AptitudeAttempt(
        user_id=int(get_jwt_identity()),
        category=category,
        difficulty=difficulty,
        score=score,
        total_questions=len(questions),
        time_taken_seconds=time_taken_seconds,
    )
    db.session.add(attempt)
    db.session.commit()

    return jsonify({"score": round(score, 2), "correct": correct, "total": len(questions)})


@aptitude_bp.get("/history")
@jwt_required()
def history():
    user_id = int(get_jwt_identity())
    attempts = (
        AptitudeAttempt.query.filter_by(user_id=user_id)
        .order_by(AptitudeAttempt.created_at.desc())
        .limit(50)
        .all()
    )
    return jsonify(
        [
            {
                "id": a.id,
                "category": a.category,
                "difficulty": a.difficulty,
                "score": a.score,
                "total_questions": a.total_questions,
                "time_taken_seconds": a.time_taken_seconds,
                "created_at": a.created_at.isoformat(),
            }
            for a in attempts
        ]
    )
