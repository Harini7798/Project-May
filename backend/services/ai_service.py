import json

import requests
from flask import current_app


class AIService:
    @staticmethod
    def _headers():
        return {
            "Authorization": "Bearer " + current_app.config["OPENAI_API_KEY"],
            "Content-Type": "application/json",
        }

    @staticmethod
    def chat(prompt):
        if not current_app.config.get("OPENAI_API_KEY"):
            return None

        payload = {
            "model": current_app.config["OPENAI_MODEL"],
            "messages": [
                {"role": "system", "content": "You are a placement preparation assistant."},
                {"role": "user", "content": prompt},
            ],
            "temperature": 0.3,
        }

        response = requests.post(
            f"{current_app.config['OPENAI_API_BASE'].rstrip('/')}/chat/completions",
            headers=AIService._headers(),
            json=payload,
            timeout=20,
        )
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]

    @staticmethod
    def analyze_resume(text):
        prompt = (
            "Analyze this resume text and return strict JSON with keys: "
            "score (0-100 number), suggestions (array), missing_skills (array).\n\n"
            # Limit payload size to control token usage and API latency/cost.
            f"Resume:\n{text[:current_app.config['RESUME_MAX_CHARS']]}"
        )
        try:
            output = AIService.chat(prompt)
            if output:
                parsed = json.loads(output)
                return parsed
        except Exception:
            pass

        # Safe local fallback
        keywords = ["python", "sql", "communication", "data structures", "system design"]
        lc = text.lower()
        missing = [k for k in keywords if k not in lc]
        score = max(45, 90 - len(missing) * 10)
        return {
            "score": score,
            "suggestions": [
                "Add measurable achievements in project descriptions.",
                "Include internship or project impact with numbers.",
            ],
            "missing_skills": missing,
        }

    @staticmethod
    def generate_interview_questions(role, count=8):
        prompt = (
            f"Generate {count} interview questions for role {role}. "
            "Return strict JSON with keys technical_questions and hr_questions as arrays."
        )
        try:
            output = AIService.chat(prompt)
            if output:
                return json.loads(output)
        except Exception:
            pass

        return {
            "technical_questions": [
                f"Explain a challenging {role} project you built.",
                "How do you optimize performance in web applications?",
                "How do you debug production issues effectively?",
                "Explain normalization and indexing in databases.",
            ],
            "hr_questions": [
                "Tell me about yourself.",
                "Describe a time you handled a conflict in a team.",
                "Why do you want this role?",
                "What are your strengths and weaknesses?",
            ],
        }
