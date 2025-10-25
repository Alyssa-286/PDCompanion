# Backend Server 🚀

Node.js + Express API server for PD SafeCap system.

## 📁 Project Structure

```
server/
├── src/
│   ├── index.js              # Main entry point
│   ├── config/
│   │   ├── database.js       # MongoDB connection
│   │   └── firebase.js       # Firebase setup (TODO)
│   ├── models/               # Database models
│   │   ├── User.js           # User schema
│   │   ├── Device.js         # Device schema
│   │   ├── SensorEvent.js    # Sensor data schema
│   │   ├── Alert.js          # Alert schema (TODO)
│   │   └── Report.js         # Report schema (TODO)
│   ├── routes/               # API routes
│   │   ├── auth.js           # Authentication routes
│   │   ├── sensor.js         # Sensor data endpoints
│   │   ├── patient.js        # Patient management
│   │   ├── caregiver.js      # Caregiver features
│   │   ├── alert.js          # Alert management
│   │   └── report.js         # Report generation
│   ├── controllers/          # Route logic (TODO)
│   │   ├── authController.js
│   │   ├── sensorController.js
│   │   └── ...
│   ├── middleware/           # Custom middleware
│   │   ├── auth.js           # JWT authentication
│   │   ├── errorHandler.js   # Error handling
│   │   └── validation.js     # Input validation (TODO)
│   ├── utils/                # Utility functions
│   │   ├── logger.js         # Winston logger
│   │   ├── notifications.js  # SMS/Push notifications (TODO)
│   │   └── aiClient.js       # AI service client (TODO)
│   └── services/             # Business logic (TODO)
│       ├── alertService.js
│       ├── notificationService.js
│       └── reportService.js
├── scripts/                  # Utility scripts
│   ├── simulateSensorData.js # Generate fake sensor data
│   └── seedDatabase.js       # Populate DB with test data (TODO)
├── tests/                    # Test files (TODO)
│   ├── auth.test.js
│   └── sensor.test.js
├── logs/                     # Log files (auto-generated)
├── .env.example              # Environment variables template
├── .gitignore
├── package.json
└── README.md                 # This file
```

## 🚀 Quick Start

### Prerequisites

- Node.js v16 or higher
- MongoDB (local or Atlas)
- npm or yarn

### Installation

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env with your values
# Required: MONGODB_URI, JWT_SECRET
# Optional: TWILIO, FIREBASE credentials

# Start development server
npm run dev
```

Server will run on http://localhost:5000

## 📝 Environment Variables

See `.env.example` for all configuration options.

**Critical variables:**

- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens (generate a random one!)
- `PORT` - Server port (default: 5000)

**Optional:**

- `TWILIO_*` - For SMS notifications
- `FIREBASE_*` - For push notifications
- `AI_SERVICE_URL` - AI microservice endpoint

## 📡 API Endpoints

### Authentication

```
POST   /api/auth/register      # Register new user
POST   /api/auth/login         # Login user
GET    /api/auth/me            # Get current user
POST   /api/auth/logout        # Logout
POST   /api/auth/forgot        # Forgot password
PUT    /api/auth/reset/:token  # Reset password
```

### Sensor Data

```
POST   /api/sensor/event       # Receive sensor data from device
GET    /api/sensor/events      # Get all events
GET    /api/sensor/events/:id  # Get specific event
GET    /api/sensor/patient/:patientId/events  # Patient's events
```

### Patient

```
GET    /api/patient/:id        # Get patient profile
PUT    /api/patient/:id        # Update patient
GET    /api/patient/:id/stats  # Get patient statistics
GET    /api/patient/:id/devices # Get patient devices
```

### Caregiver

```
GET    /api/caregiver/:id/patients      # Get caregiver's patients
POST   /api/caregiver/assign            # Assign caregiver to patient
DELETE /api/caregiver/unassign/:id      # Unassign caregiver
```

### Alerts

```
GET    /api/alert                       # Get all alerts
GET    /api/alert/patient/:id           # Patient's alerts
POST   /api/alert                       # Create alert
PUT    /api/alert/:id/acknowledge       # Acknowledge alert
PUT    /api/alert/:id/resolve           # Resolve alert
```

### Reports

```
GET    /api/report/patient/:id/weekly   # Weekly report
GET    /api/report/patient/:id/monthly  # Monthly report
POST   /api/report/generate             # Generate custom report
```

## 🧪 Testing the API

### Using cURL

```bash
# Health check
curl http://localhost:5000/health

# Register user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Patient",
    "email": "patient@test.com",
    "password": "password123",
    "phone": "+1234567890",
    "role": "patient"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "patient@test.com",
    "password": "password123"
  }'

# Send sensor data (replace TOKEN with JWT from login)
curl -X POST http://localhost:5000/api/sensor/event \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "deviceId": "cap_001",
    "patientId": "PATIENT_ID",
    "type": "tremor",
    "features": {
      "accel_rms": 0.25,
      "fft_peak_freq": 4.5
    }
  }'
```

### Using Postman

Import `docs/postman_collection.json` for pre-configured requests.

### Using Test Script

```bash
# Generate fake sensor data
npm run simulate
```

## 🔧 Development

### Scripts

```bash
npm start       # Production mode
npm run dev     # Development with auto-reload
npm test        # Run tests
npm run lint    # Check code style
```

### Adding a New Route

1. **Create Model** (if needed): `src/models/YourModel.js`
2. **Create Controller**: `src/controllers/yourController.js`
3. **Create Routes**: `src/routes/your.js`
4. **Register Route**: Add to `src/index.js`

Example:

```javascript
// src/routes/example.js
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");

router.get("/", protect, async (req, res) => {
  res.json({ message: "Example route" });
});

module.exports = router;

// src/index.js
const exampleRoutes = require("./routes/example");
app.use("/api/example", exampleRoutes);
```

## 🔐 Authentication Flow

1. **Register/Login** → Get JWT token
2. **Include token in requests**: `Authorization: Bearer <token>`
3. **Protected routes** check token with `protect` middleware
4. **Role-based access** with `authorize` middleware

```javascript
// Protect route
router.get("/profile", protect, getProfile);

// Admin only
router.delete("/user/:id", protect, authorize("admin"), deleteUser);
```

## 🌐 WebSocket (Socket.io)

Real-time features use Socket.io:

```javascript
// Client connection
const socket = io("http://localhost:5000");

// Join patient room
socket.emit("join-patient-room", patientId);

// Listen for real-time alerts
socket.on("new-alert", (alert) => {
  console.log("Alert received:", alert);
});

// Listen for sensor updates
socket.on("sensor-update", (data) => {
  console.log("Sensor data:", data);
});
```

**Server side** (in routes/controllers):

```javascript
// Get socket.io instance
const io = req.app.get("io");

// Emit to specific patient room
io.to(`patient-${patientId}`).emit("new-alert", alertData);

// Broadcast to all
io.emit("system-announcement", message);
```

## 📊 Database Models

### User

- Authentication
- Profile information
- Roles (patient, caregiver, admin)
- Relationships

### Device

- Hardware information
- Status (online, battery, etc.)
- Configuration
- Calibration data

### SensorEvent

- Sensor readings
- Processed features
- AI predictions
- Timestamps

### Alert

- Generated from events
- Severity levels
- Notification status
- Resolution tracking

### Report

- Weekly/monthly summaries
- AI-generated insights
- Trends and patterns

## 🚨 Error Handling

All errors are caught and formatted by `errorHandler` middleware:

```javascript
// Throw error in controller
if (!user) {
  const error = new Error('User not found');
  error.statusCode = 404;
  throw error;
}

// Or use next(error)
return next(error);

// Response format
{
  "status": "error",
  "message": "User not found"
}
```

## 📝 Logging

Using Winston logger:

```javascript
const logger = require("./utils/logger");

logger.info("User logged in");
logger.warn("Low battery detected");
logger.error("Database connection failed", error);
logger.debug("Detailed debug info");
```

Logs are saved to:

- `logs/combined.log` - All logs
- `logs/error.log` - Errors only
- Console - Development

## 🔔 Notifications

### SMS (Twilio)

```javascript
const { sendSMS } = require("./utils/notifications");

await sendSMS(phoneNumber, "Fall detected!");
```

### Push (Firebase)

```javascript
const { sendPushNotification } = require("./utils/notifications");

await sendPushNotification(userId, {
  title: "Alert",
  body: "Fall detected",
  data: { type: "fall" },
});
```

## 🤖 AI Integration

Call AI microservice for predictions:

```javascript
const { predictTremor } = require("./utils/aiClient");

const prediction = await predictTremor(features);
// { severity: 'moderate', confidence: 0.85 }
```

## 🐛 Troubleshooting

### MongoDB Connection Fails

- Check `MONGODB_URI` in `.env`
- Ensure MongoDB is running (local) or accessible (Atlas)
- Check IP whitelist in Atlas

### JWT Errors

- Verify `JWT_SECRET` is set
- Check token is sent in Authorization header
- Token format: `Bearer <token>`

### Port Already in Use

- Change `PORT` in `.env`
- Or kill process: `lsof -ti:5000 | xargs kill`

### CORS Errors

- Add frontend URL to `CORS_ORIGINS` in `.env`
- Ensure credentials: true in CORS config

## 📦 Deployment

### Heroku

```bash
# Login
heroku login

# Create app
heroku create pd-safecap-api

# Set environment variables
heroku config:set MONGODB_URI=...
heroku config:set JWT_SECRET=...

# Deploy
git push heroku main
```

### Railway

```bash
# Install CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### Docker

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## 🔒 Security Checklist

- [ ] Environment variables not committed
- [ ] JWT secret is random and secure
- [ ] Passwords are hashed (bcrypt)
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] Input validation on all endpoints
- [ ] Helmet.js security headers
- [ ] HTTPS in production
- [ ] MongoDB credentials secured

## 📚 Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [Mongoose Documentation](https://mongoosejs.com/)
- [JWT.io](https://jwt.io/)
- [Socket.io Documentation](https://socket.io/docs/)
- [MongoDB Atlas](https://cloud.mongodb.com/)

## 🤝 Team Contribution Guide

1. **Create feature branch**: `git checkout -b feature/your-feature`
2. **Write code with comments**
3. **Test your changes**
4. **Commit**: `git commit -m "Add: your feature"`
5. **Push**: `git push origin feature/your-feature`
6. **Create Pull Request**

## 📞 Need Help?

Check:

1. This README
2. Code comments in files
3. `docs/` folder
4. Team lead

---

**Happy Coding! 🧢💻**
