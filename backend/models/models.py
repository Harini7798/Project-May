from datetime import datetime

from config.extensions import db


class TimestampMixin:
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class User(db.Model, TimestampMixin):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), default="student", nullable=False)
    target_role = db.Column(db.String(100))


class AptitudeQuestion(db.Model, TimestampMixin):
    __tablename__ = "aptitude_questions"

    id = db.Column(db.Integer, primary_key=True)
    category = db.Column(db.String(50), nullable=False)
    difficulty = db.Column(db.String(20), nullable=False)
    question = db.Column(db.Text, nullable=False)
    option_a = db.Column(db.String(255), nullable=False)
    option_b = db.Column(db.String(255), nullable=False)
    option_c = db.Column(db.String(255), nullable=False)
    option_d = db.Column(db.String(255), nullable=False)
    correct_option = db.Column(db.String(1), nullable=False)


class AptitudeAttempt(db.Model, TimestampMixin):
    __tablename__ = "aptitude_attempts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    category = db.Column(db.String(50), nullable=False)
    difficulty = db.Column(db.String(20), nullable=False)
    score = db.Column(db.Float, nullable=False)
    total_questions = db.Column(db.Integer, nullable=False)
    time_taken_seconds = db.Column(db.Integer, default=0)


class CodingProgress(db.Model, TimestampMixin):
    __tablename__ = "coding_progress"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    question_title = db.Column(db.String(255), nullable=False)
    platform = db.Column(db.String(50), nullable=False)
    difficulty = db.Column(db.String(20), nullable=False)
    topic = db.Column(db.String(50), nullable=False)
    solved_on = db.Column(db.Date, nullable=False)


class CodingQuestion(db.Model, TimestampMixin):
    __tablename__ = "coding_questions"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    platform = db.Column(db.String(50), nullable=False)
    difficulty = db.Column(db.String(20), nullable=False)
    topic = db.Column(db.String(50), nullable=False)


class ResumeAnalysis(db.Model, TimestampMixin):
    __tablename__ = "resume_analysis"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    extracted_text = db.Column(db.Text, nullable=False)
    analysis = db.Column(db.Text, nullable=False)
    score = db.Column(db.Float, nullable=False)
    missing_skills = db.Column(db.Text)


class InterviewQuestion(db.Model, TimestampMixin):
    __tablename__ = "interview_questions"

    id = db.Column(db.Integer, primary_key=True)
    role = db.Column(db.String(100), nullable=False)
    question_type = db.Column(db.String(20), nullable=False)
    question = db.Column(db.Text, nullable=False)
    source = db.Column(db.String(20), nullable=False, default="preloaded")


class Bookmark(db.Model, TimestampMixin):
    __tablename__ = "bookmarks"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    interview_question_id = db.Column(db.Integer, db.ForeignKey("interview_questions.id"), nullable=False)
    completed = db.Column(db.Boolean, default=False, nullable=False)


class DashboardStatistic(db.Model, TimestampMixin):
    __tablename__ = "dashboard_statistics"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    readiness_score = db.Column(db.Float, nullable=False)
    aptitude_score = db.Column(db.Float, nullable=False)
    coding_score = db.Column(db.Float, nullable=False)
    resume_score = db.Column(db.Float, nullable=False)
    interview_score = db.Column(db.Float, nullable=False)
