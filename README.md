# PD SafeCap + Wrist Companion 🧢⌚

## Project Overview

**PD SafeCap** is an end-to-end IoT + AI system designed to improve safety, monitoring, therapy, and caregiver support for Parkinson's Disease patients.

### What We're Building:

1. **PD SafeCap (Cap Module)** - Smart cap with fall detection, head impact monitoring, and SOS button
2. **Wrist Companion** - Lightweight wearable for clinical tremor measurement
3. **Dual Dashboards** - Patient dashboard (therapy, stats) + Caregiver dashboard (alerts, tracking)
4. **AI Analytics** - Real-time tremor classification, fall detection, and weekly reports
5. **Cloud Backend** - Secure API for data management, notifications, and automation

---

## 🎯 Hackathon Goals (MVP)

- ✅ Functional cap + wrist hardware prototypes
- ✅ Real-time tremor detection (FFT-based)
- ✅ Fall detection with caregiver alerts
- ✅ Patient & Caregiver web dashboards
- ✅ Simple AI model for tremor severity classification
- ✅ SMS/Push notifications to caregivers
- ✅ Live demo with simulated events

---

## 📁 Project Structure

```
PD-SafeCap/
├── client/                 # React frontend (Patient + Caregiver dashboards)
├── server/                 # Node.js + Express backend API
├── ai-engine/             # Python Flask AI microservice
├── hardware/              # ESP32 firmware for cap + wrist modules
├── docs/                  # Documentation, API specs, guides
├── .gitignore
├── README.md
└── LICENSE
```

---

## 🚀 Quick Start Guide

### Prerequisites

- **Hardware**: ESP32 DevKit, MPU6050 sensors, jumper wires, battery
- **Software**: Node.js (v16+), Python (3.8+), MongoDB Atlas account, Firebase account
- **Tools**: VS Code, Arduino IDE or PlatformIO, Git, Postman

### Step-by-Step Setup

#### 1️⃣ Clone the Repository

```bash
git clone <your-repo-url>
cd PD-SafeCap
```

#### 2️⃣ Set Up Backend (Server)

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, Firebase, Twilio keys
npm run dev
```

Backend will run on `http://localhost:5000`

#### 3️⃣ Set Up AI Microservice

```bash
cd ai-engine
pip install -r requirements.txt
cp .env.example .env
# Edit .env if needed
python app.py
```

AI service will run on `http://localhost:5001`

#### 4️⃣ Set Up Frontend (Client)

```bash
cd client
npm install
cp .env.example .env
# Edit .env with backend API URL
npm start
```

Frontend will run on `http://localhost:3000`

#### 5️⃣ Flash Hardware (ESP32)

- Open `hardware/pd_cap_esp32/pd_cap_esp32.ino` in Arduino IDE
- Install required libraries (listed in hardware README)
- Update Wi-Fi credentials in the code
- Select board: ESP32 Dev Module
- Upload to ESP32
- Repeat for wrist module: `hardware/pd_wrist_esp32/pd_wrist_esp32.ino`

---

## 🧪 Testing Without Hardware

We've included sample data generators so you can test the full stack without physical devices:

```bash
# Generate and send fake sensor data
cd server
node scripts/simulateSensorData.js
```

Or use the Postman collection in `docs/postman_collection.json`

---

## 📊 Tech Stack

### Hardware

- **Microcontroller**: ESP32-C3 / ESP32 DevKit
- **Sensors**: MPU6050 (accelerometer + gyroscope)
- **Connectivity**: Wi-Fi, BLE
- **Power**: LiPo battery (500-1000mAh)

### Backend

- **Runtime**: Node.js + Express
- **Database**: MongoDB Atlas
- **Auth**: JWT tokens
- **Notifications**: Firebase Cloud Messaging, Twilio SMS
- **Real-time**: Socket.io

### AI/ML

- **Framework**: Python Flask
- **ML Libraries**: scikit-learn, TensorFlow/PyTorch
- **Features**: FFT analysis, time-domain features
- **Models**: Tremor classifier, Fall detector

### Frontend

- **Framework**: React 18
- **UI Library**: Material-UI / Tailwind CSS
- **Charts**: Recharts / Chart.js
- **Real-time**: Socket.io-client

---

## 🏗️ Architecture Overview

```
┌─────────────┐         ┌─────────────┐
│  Cap ESP32  │────────▶│   Wi-Fi/    │
│  (MPU6050)  │         │   Firebase  │
└─────────────┘         └──────┬──────┘
                               │
┌─────────────┐                │         ┌──────────────┐
│ Wrist ESP32 │────────────────┼────────▶│   Backend    │
│  (MPU6050)  │   BLE/Wi-Fi    │         │   (Express)  │
└─────────────┘                │         └──────┬───────┘
                               │                │
                               │         ┌──────▼───────┐
                               │         │  AI Engine   │
                               │         │   (Flask)    │
                               │         └──────┬───────┘
                               │                │
┌─────────────┐         ┌──────▼────────────────▼──────┐
│   Patient   │◀────────│      React Frontend         │
│  Dashboard  │         │  (Patient + Caregiver)      │
└─────────────┘         └─────────────────────────────┘
┌─────────────┐
│  Caregiver  │
│  Dashboard  │
└─────────────┘
```

---

## 🎯 Key Features

### For Patients

- 📈 Real-time tremor monitoring graphs
- 💊 Medication reminders and tracking
- 🎵 Music therapy integration
- 🏋️ Exercise coach with video guides
- 👥 Community forum for support
- 📊 Weekly health reports

### For Caregivers

- 🚨 Instant fall/emergency alerts (SMS + Push)
- 📍 Live patient status tracking
- 📅 Weekly summary reports
- 🤖 AI assistant for booking appointments
- 📞 Direct communication channel

### AI-Powered

- Tremor severity classification (none/mild/moderate/severe)
- Fall detection and prediction
- Medication response tracking
- Automated weekly health summaries
- Therapy recommendations

---

## 🛡️ Security & Privacy

- 🔒 HTTPS/TLS for all API communication
- 🔑 JWT-based authentication
- 🚫 No storage of raw sensor data (only features)
- ✅ Explicit consent required for GPS/location
- ⚠️ Clear disclaimer: "Assistive device - not a medical diagnostic tool"

---

## 🧪 Testing

```bash
# Backend tests
cd server
npm test

# AI model tests
cd ai-engine
pytest

# Frontend tests
cd client
npm test
```

---

## 📱 Demo Script (3 minutes)

1. **Intro** (30s): Explain Parkinson's challenges
2. **Hardware Demo** (20s): Show cap + wrist devices
3. **Live Demo** (90s):
   - Simulate tremor → show detection
   - Simulate fall → trigger alert
   - Show caregiver notification
4. **AI Features** (30s): Tremor classification + weekly report
5. **Impact** (30s): Cost, scalability, future roadmap

---

## 🎯 Success Metrics

- ⏱️ Latency: Sensor → Dashboard < 30 seconds
- 🎯 Detection Accuracy: > 80% on test data
- 🔋 Battery Life: 6-8 hours continuous use
- ❌ False Alert Rate: < 5%

---

## 🚧 Known Limitations (MVP)

- Not a medical diagnostic device (requires clinical validation)
- Basic AI models (will improve with more training data)
- Limited battery optimization
- No automated emergency service calls (caregiver notification only)

---

## 🛣️ Roadmap (Post-Hackathon)

- [ ] Advanced ML models with more training data
- [ ] Voice command integration
- [ ] Medication adherence tracking via computer vision
- [ ] Integration with clinician portals
- [ ] Mobile app for iOS/Android
- [ ] Multi-language support
- [ ] Clinical trials and FDA pathway

---

## 👥 Team

- **Hardware Engineer**: ESP32 firmware, sensor integration, power management
- **Backend Engineer**: API development, database, notifications
- **Frontend Engineer**: React dashboards, UI/UX, real-time updates
- **ML Engineer**: AI models, feature engineering, training pipeline
- **Team Lead**: Architecture, integration, demo, pitch

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🆘 Help & Support

- 📖 Check `docs/` folder for detailed guides
- 🐛 Found a bug? Open an issue
- 💡 Have an idea? Submit a PR
- 📧 Questions? Contact the team

---

## 🙏 Acknowledgments

- Public PD datasets: ParaDigMa, MJFF
- Open-source libraries and frameworks
- Hackathon organizers and mentors

---

**⚠️ DISCLAIMER**: This is an assistive monitoring device developed for a hackathon. It is NOT a medical diagnostic tool and should not replace professional medical advice, diagnosis, or treatment. Always consult qualified healthcare providers for medical decisions.

---

**Built with ❤️ for the Parkinson's community**
