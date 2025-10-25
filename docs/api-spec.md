# API Spec (MVP)

Base URL: http://localhost:5000

Auth

- POST /api/auth/register { name, email, password, phone, role }
- POST /api/auth/login { email, password } -> { token, user }
- GET /api/auth/me (Bearer token)

Sensor

- POST /api/sensor/event { deviceId, patientId, type, features, timestamp? }
- GET /api/sensor/patient/:patientId/events?type=&startDate=&endDate=&limit=
- GET /api/sensor/patient/:patientId/stats?days=7

Alerts

- GET /api/alert?patientId=&status=&limit=
- PUT /api/alert/:id/acknowledge
- PUT /api/alert/:id/resolve

Reports

- GET /api/report/patient/:id/weekly?date=
- POST /api/report/generate { patientId, range }

AI Engine

- POST /predict/tremor { features }
- POST /predict/fall { features }
- GET /generateReport?patientId=&from=&to=
