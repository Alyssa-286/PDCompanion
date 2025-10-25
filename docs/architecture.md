# Architecture Overview

```
[Cap ESP32] --Wi-Fi/BLE--> [Backend API] --calls--> [AI Engine]
     |                               |                 |
   MPU6050                       MongoDB             Heuristics
     |                               |                 |
[Wrist ESP32] --Wi-Fi/BLE--> [Socket.io] --> [React Client]
```

Key notes:

- Devices send feature windows to `/api/sensor/event`
- Backend persists to MongoDB; emits WebSocket updates
- AI Engine (Flask) returns simple predictions via HTTP
- Client (React) displays live charts and alerts
