# Deployment Guide (MVP)

## Backend (Render/Railway/Heroku)

- Set environment variables from `server/.env.example`
- Build command: `npm install`
- Start command: `npm start`

## AI Engine (Render/Railway)

- Python 3.10+
- Build: `pip install -r requirements.txt`
- Start: `python app.py`

## Client (Vercel/Netlify)

- Build command: `npm run build`
- Output dir: `dist`
- Env: `VITE_API_URL`, `VITE_WS_URL`

## MongoDB Atlas

- Create free cluster
- Whitelist IP
- Use `MONGODB_URI`
