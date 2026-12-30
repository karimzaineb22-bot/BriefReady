import os
import json
from pathlib import Path
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from groq import Groq

env_path = Path(__file__).resolve().parent / ".env"

def load_api_key() -> str:
    for enc in ("utf-8-sig", "utf-16", "utf-8"):
        try:
            load_dotenv(dotenv_path=env_path, override=True, encoding=enc)
            if os.getenv("GROQ_API_KEY"):
                return os.getenv("GROQ_API_KEY").strip()
        except Exception:
            continue
    return ""

app = Flask(__name__)
CORS(app)

REQUIRED_LIST_FIELDS = [
    "confirmed",
    "unclear",
    "missing",
    "checklist",
    "questions",
]

def format_analysis_response(raw_data: dict, user_request: str) -> dict:
    formatted = {}
    for field in REQUIRED_LIST_FIELDS:
        value = raw_data.get(field)
        formatted[field] = value if isinstance(value, list) else []

    brief = raw_data.get("brief")
    if isinstance(brief, dict):
        formatted["brief"] = brief
    else:
        formatted["brief"] = {
            "overview": "To be confirmed.",
            "deliverables": "To be confirmed.",
            "timeline": "To be confirmed.",
        }

    return formatted

def run_ai_extraction(user_request: str) -> dict:
    api_key = load_api_key()
    if not api_key:
        raise ValueError(f"GROQ_API_KEY not found in {env_path}")

    client = Groq(api_key=api_key)

    system_prompt = """
    You are an expert technical project analyst for BriefReady.
    Analyse the client's project request and extract requirements, classify them, and provide exact evidence quotes from the text.
    Return ONLY valid JSON matching this exact structure:
    {
        "confirmed": [
            {
                "requirement": "Clear description of an explicitly confirmed requirement",
                "quote": "Exact verbatim substring from the client's text supporting this"
            }
        ],
        "unclear": [
            {
                "requirement": "Requirement or detail mentioned ambiguously or needing clarification",
                "quote": "Exact verbatim substring from the client's text showing the ambiguity"
            }
        ],
        "missing": [
            {
                "requirement": "Important project detail not mentioned at all (e.g., timeline, budget, target platform, auth, hosting)"
            }
        ],
        "checklist": [
            {
                "item": "Actionable next step for the project team before starting development"
            }
        ],
        "questions": [
            {
                "question": "Specific, polite clarifying question to ask the client"
            }
        ],
        "brief": {
            "overview": "Concise 2-3 sentence summary of the project goals",
            "deliverables": "Comma-separated or concise summary of expected deliverables",
            "timeline": "Extracted timeline or 'To be confirmed'"
        }
    }
    """

    chat_completion = client.chat.completions.create(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Client Project Request:\n{user_request}"},
        ],
        model="openai/gpt-oss-120b",
        temperature=0.2,
        response_format={"type": "json_object"},
    )

    content = chat_completion.choices[0].message.content
    return json.loads(content)

@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({"status": "ok"}), 200

@app.route("/api/analyse", methods=["POST"])
def analyse_request():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON payload."}), 400

    user_request = data.get("request")
    if not isinstance(user_request, str) or len(user_request.strip()) < 20:
        return jsonify({
            "error": "Please enter a project request with more than 20 characters."
        }), 400

    try:
        raw_result = run_ai_extraction(user_request.strip())
        response_payload = format_analysis_response(raw_result, user_request.strip())
        return jsonify(response_payload), 200
    except Exception as exc:
        print("ANALYSE ERROR:", exc)
        return jsonify({
            "error": "Failed to analyse project request.",
            "details": str(exc),
        }), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)