import os

from dotenv import load_dotenv
from flask import Flask, jsonify

from config.extensions import bcrypt, cors, db, jwt
from config.settings import Config
from routes.admin import admin_bp
from routes.analytics import analytics_bp
from routes.aptitude import aptitude_bp
from routes.auth import auth_bp
from routes.coding import coding_bp
from routes.dashboard import dashboard_bp
from routes.interview import interview_bp
from routes.resume import resume_bp

load_dotenv()


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": os.getenv("CORS_ORIGIN", "*")}})

    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(aptitude_bp)
    app.register_blueprint(coding_bp)
    app.register_blueprint(resume_bp)
    app.register_blueprint(interview_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(admin_bp)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"message": str(error)}), 400

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"message": "Resource not found"}), 404

    @app.errorhandler(500)
    def server_error(error):
        return jsonify({"message": "Internal server error"}), 500

    with app.app_context():
        db.create_all()

    return app


if __name__ == "__main__":
    debug_mode = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    create_app().run(host="0.0.0.0", port=5000, debug=debug_mode)
