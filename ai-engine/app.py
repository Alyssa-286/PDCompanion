"""
PD SafeCap - AI Engine (Flask)

Purpose:
- Provide simple, fast AI endpoints for tremor/fall predictions and weekly reports.
- This is a stubbed service with clear comments so the team can extend it.

Endpoints:
- POST /predict/tremor { feature_vector or features } -> { severity, score, confidence }
- POST /predict/fall   { feature_vector or features } -> { probability, detected }
- GET  /generateReport?patientId=&from=&to= -> { summaryText, metrics }

How to run:
- pip install -r requirements.txt
- python app.py

Notes for beginners:
- Flask is a lightweight Python web framework.
- Each @app.route defines a URL endpoint.
- request.get_json() reads JSON body.
- return jsonify(dict) sends JSON response.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import numpy as np
from dotenv import load_dotenv

# Local services (placeholders with simple logic)
from services.tremor_model import TremorModel
from services.fall_model import FallModel

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": os.getenv("CORS_ORIGINS", "*").split(",")}})

# Initialize placeholder models
TREMOR_MODEL = TremorModel()
FALL_MODEL = FallModel()

@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "ai-engine",
        "version": "0.1.0",
    })

@app.post("/predict/tremor")
def predict_tremor():
    data = request.get_json(force=True, silent=True) or {}
    # Expect either a raw feature_vector list or a dict of named features
    features = data.get("feature_vector") or data.get("features") or {}

    # Simple guard
    if not features:
        return jsonify({"error": "No features provided"}), 400

    # Placeholder prediction using simple heuristics
    pred = TREMOR_MODEL.predict(features)
    return jsonify(pred)

@app.post("/predict/fall")
def predict_fall():
    data = request.get_json(force=True, silent=True) or {}
    features = data.get("feature_vector") or data.get("features") or {}

    if not features:
        return jsonify({"error": "No features provided"}), 400

    pred = FALL_MODEL.predict(features)
    return jsonify(pred)

@app.get("/generateReport")
def generate_report():
    # Very simple template-based weekly report stub
    patient_id = request.args.get("patientId", "unknown")
    start = request.args.get("from")
    end = request.args.get("to")

    summary = {
        "patientId": patient_id,
        "weekStart": start,
        "weekEnd": end,
        "summaryText": (
            "This is a stubbed weekly report. Replace with real aggregation "
            "from MongoDB via the backend calling this service."
        ),
        "metrics": {
            "tremor.mild": 5,
            "tremor.moderate": 3,
            "tremor.severe": 1,
            "falls": 0,
        },
        "recommendations": [
            "Try a 10-minute guided hand exercise twice daily.",
            "Log medication timings to correlate with tremor reductions.",
        ],
    }
    return jsonify(summary)

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5001))
    host = os.getenv("HOST", "0.0.0.0")
    app.run(host=host, port=port, debug=True)
