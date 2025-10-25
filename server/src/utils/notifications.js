// Notifications helper: Twilio SMS and Firebase Push (placeholders)
const logger = require('./logger')

// Lazy-load dependencies so devs without credentials don't crash on import
let twilioClient = null
try {
  const twilio = require('twilio')
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  }
} catch (_) {}

let fcm = null
try {
  const admin = require('firebase-admin')
  if (!admin.apps.length && process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    admin.initializeApp({
      credential: admin.credential.cert(require(process.env.FIREBASE_SERVICE_ACCOUNT_PATH)),
    })
    fcm = admin.messaging()
  }
} catch (_) {}

async function sendSMS(to, body) {
  if (!twilioClient) {
    logger.warn('Twilio not configured; skipping SMS')
    return { skipped: true }
  }
  return twilioClient.messages.create({ to, from: process.env.TWILIO_PHONE_NUMBER, body })
}

async function sendPushNotification(tokenOrUser, payload) {
  if (!fcm) {
    logger.warn('Firebase not configured; skipping push')
    return { skipped: true }
  }
  // tokenOrUser could be a token string; extend as needed
  const token = typeof tokenOrUser === 'string' ? tokenOrUser : tokenOrUser?.notifications?.fcmToken
  if (!token) return { skipped: true }
  return fcm.send({ token, notification: { title: payload.title, body: payload.body }, data: payload.data || {} })
}

module.exports = { sendSMS, sendPushNotification }
