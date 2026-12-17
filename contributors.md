````markdown
# 🤝 Contributing to PDCompanion

Welcome to **PDCompanion** — a smart IoT + AI solution for Parkinson’s disease monitoring and support.  
This document will guide contributors on how to properly work with our codebase.

---

## 🧠 Project Overview

**PDCompanion** is a hybrid IoT + AI platform with two devices:

- 🧢 **Smart PD Cap** — detects falls, emergencies, and sends SOS alerts.
- ⌚ **Smart Wristband** — monitors tremors and motor activity for clinical tracking.

All data flows into a **cloud-based MERN dashboard** for:

- Patients and Caretakers
- Real-time monitoring
- Alerts, statistics, community, and AI insights

---

## 🧩 Tech Stack

| Layer                    | Technologies                                |
| ------------------------ | ------------------------------------------- |
| **Frontend**             | React + Tailwind CSS                        |
| **Backend**              | Node.js + Express.js                        |
| **Database**             | MongoDB (Atlas)                             |
| **AI/ML**                | TensorFlow / Scikit-learn models            |
| **IoT Hardware**         | ESP32, MPU6050, Pulse Sensor, DHT22, Buzzer |
| **Communication**        | MQTT / BLE + Cloud API                      |
| **Dashboard Deployment** | Render / Vercel                             |

---

## 🧭 Contribution Workflow

Follow these steps **exactly** to keep our main branch clean and reviewable.

### 1️⃣ Clone the repository

```bash
git clone https://github.com/Alyssa-286/PDCompanion.git
cd PDCompanion
```
````

### 2️⃣ Create a new branch

Create your own branch **before editing** any files.

```bash
git checkout -b feature/<your-feature-name>
# Example:
# git checkout -b feature/patient-dashboard
```

### 3️⃣ Make your changes

- Follow folder structure and naming conventions.
- Write clear, commented, and modular code.
- Commit frequently with short, descriptive messages.

```bash
git add .
git commit -m "Added tremor analysis component in patient dashboard"
```

### 4️⃣ Push your branch

```bash
git push origin feature/<your-feature-name>
```

### 5️⃣ Open a Pull Request (PR)

1. Go to the repo on GitHub.
2. Click **“Compare & Pull Request”**.
3. Add a short title and clear description of what you did.
4. Submit for review — **Alyssa** must approve before merging.

⚠️ **DO NOT PUSH DIRECTLY TO MAIN.**
All contributions go through a PR and review.

---

## ✅ Code Review Rules

- PRs require **at least one approval** (Alyssa).
- Fix any issues raised during review.
- Once approved, your PR will be merged.

---

## 🧠 Coding Conventions

- Use **camelCase** for variables and functions.
- Use **PascalCase** for React components.
- Keep commits atomic (1 feature or fix per commit).
- Write meaningful commit messages:

  - ✅ `feat: added BLE data handler`
  - ✅ `fix: corrected sensor calibration formula`
  - ❌ `update file` or `stuff done`

---

## 🧩 Folder Structure Overview

```
PDCompanion/
├── hardware/
│   ├── firmware_cap/
│   ├── firmware_wrist/
├── server/
│   ├── models/
│   ├── routes/
│   ├── controllers/
│   ├── utils/
│   └── server.js
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── ai/
│   │   ├── dashboard/
│   │   └── App.jsx
│   └── package.json
├── ml_models/
│   ├── tremor_analysis.ipynb
│   └── fall_detection_model.pkl
├── .github/
│   ├── CODEOWNERS
│   └── workflows/
│       └── lint.yml
└── CONTRIBUTING.md
```

---

## 🧰 Optional Setup Commands

Install dependencies:

```bash
npm install
```

Run the backend:

```bash
cd server
npm start
```

Run the frontend:

```bash
cd client
npm run dev
```

---

## 💬 Communication Guidelines

- Discuss all major changes in the **Issues** tab first.
- Be respectful and keep code comments professional.
- If stuck, tag Alyssa in your PR for clarification.

---

### 🏁 Let’s Build Something Impactful!

Remember — PDCompanion isn’t just another hackathon project.
It’s a chance to **improve real lives** through IoT + AI innovation ❤️

```


```
