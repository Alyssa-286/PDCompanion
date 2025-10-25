# Client (Vite + React + Tailwind + Recharts)

Patient and Caregiver dashboards with real-time charts.

This is a lightweight scaffold with comments guiding what to implement.

## Stack

- Vite (fast dev server)
- React 18
- Tailwind CSS
- Recharts (charts)
- Socket.io client (real-time updates)
- Axios (API calls)

## Quick start

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Dev server: http://localhost:5173

## Structure

```
client/
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── .env.example
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles/index.css
    ├── components/
    │   ├── PatientDashboard.jsx
    │   ├── CaregiverDashboard.jsx
    │   └── charts/TremorChart.jsx
    ├── pages/
    │   └── Login.jsx
    └── services/
        ├── api.js
        └── socket.js
```

## Notes

- Keep components small and commented.
- Use services/api.js for all HTTP calls (centralized baseURL, auth header).
- Use services/socket.js for WebSocket connections.
- Tailwind is pre-wired via styles/index.css.
