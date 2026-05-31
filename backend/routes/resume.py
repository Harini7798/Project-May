import json

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from config.extensions import db
from models import ResumeAnalysis
from services.ai_service import AIService
from services.pdf_service import PDFService

resume_bp = Blueprint("resume", __name__, url_prefix="/api/resume")


@resume_bp.post("/analyze")
@jwt_required()
def analyze_resume():
    if "resume" not in request.files:
        return jsonify({"message": "Resume file is required"}), 400

    file = request.files["resume"]
    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"message": "Only PDF files are supported"}), 400

    extracted_text = PDFService.extract_text(file)
    if not extracted_text:
        return jsonify({"message": "Could not extract text from PDF"}), 400

    ai_result = AIService.analyze_resume(extracted_text)
    analysis = ResumeAnalysis(
        user_id=int(get_jwt_identity()),
        filename=file.filename,
        extracted_text=extracted_text,
        analysis=json.dumps(ai_result.get("suggestions", [])),
        score=float(ai_result.get("score", 0)),
        missing_skills=json.dumps(ai_result.get("missing_skills", [])),
    )

    db.session.add(analysis)
    db.session.commit()

    return jsonify(
        {
            "id": analysis.id,
            "score": analysis.score,
            "suggestions": ai_result.get("suggestions", []),
            "missing_skills": ai_result.get("missing_skills", []),
        }
    )


@resume_bp.get("/history")
@jwt_required()
def history():
    rows = (
        ResumeAnalysis.query.filter_by(user_id=int(get_jwt_identity()))
        .order_by(ResumeAnalysis.created_at.desc())
        .limit(20)
        .all()
    )
    return jsonify(
        [
            {
                "id": row.id,
                "filename": row.filename,
                "score": row.score,
                "analysis": json.loads(row.analysis),
                "missing_skills": json.loads(row.missing_skills or "[]"),
                "created_at": row.created_at.isoformat(),
            }
            for row in rows
        ]
    )
