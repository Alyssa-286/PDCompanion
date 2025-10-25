# AI Engine (Flask) 🤖

This microservice provides simple AI endpoints for PD SafeCap:

- /predict/tremor → classifies tremor severity from features
- /predict/fall → estimates fall probability from features
- /generateReport → produces a weekly summary (stub)

All files are lightweight templates with comments to guide you.

## Structure

```
ai-engine/
├── app.py                   # Flask app with routes (stubbed logic)
├── requirements.txt         # Python dependencies
├── .env.example             # Config template
├── services/
│   ├── tremor_model.py      # Placeholder tremor model wrapper
│   └── fall_model.py        # Placeholder fall model wrapper
├── utils/
│   └── features.py          # Feature helpers (FFT, RMS, etc.)
├── models/
│   └── placeholder.txt      # Put trained models here (Git-ignored)
├── tests/
│   └── test_app.py          # Minimal test placeholders
└── README.md
```

## Quick start

```bash
cd ai-engine
python -m venv .venv
. .venv/Scripts/activate  # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
python app.py
```

Server runs on http://localhost:5001

## Notes

- Keep models small for hackathon. Stubs are fine.
- If you have time, implement real FFT-based tremor scoring in utils/features.py and update services.
- Prefer JSON I/O; keep payloads small.
