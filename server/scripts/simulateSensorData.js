/*
 Simulate sensor events for local testing without hardware.
 Usage:
   node scripts/simulateSensorData.js
*/
const axios = require('axios')

const API = process.env.API_URL || 'http://localhost:5000'
const PATIENT_ID = process.env.PATIENT_ID || 'patient_001'

async function sendTremor() {
  const features = {
    rms: Number((Math.random() * 0.6).toFixed(3)),
    peak_freq: Number((3 + Math.random() * 4).toFixed(2)), // 3-7 Hz
    peak_power: Number((Math.random()).toFixed(3)),
    variance: Number((Math.random() * 0.1).toFixed(3)),
  }
  await axios.post(`${API}/api/sensor/event`, {
    deviceId: 'wrist_001',
    patientId: PATIENT_ID,
    type: 'tremor',
    features,
  })
  console.log('Tremor event sent', features)
}

async function sendFall() {
  const features = {
    accel_magnitude: Number((2.0 + Math.random() * 2.0).toFixed(2)),
    motion_variance: Number((Math.random() * 0.1).toFixed(3)),
  }
  await axios.post(`${API}/api/sensor/event`, {
    deviceId: 'cap_001',
    patientId: PATIENT_ID,
    type: 'fall',
    features,
    predictions: { fall: { detected: true, probability: 0.8, confidence: 0.8 } },
  })
  console.log('Fall event sent', features)
}

async function main() {
  console.log('Simulating sensor data to', API)
  // Send a few tremor events, then a fall
  for (let i = 0; i < 5; i++) {
    await sendTremor()
    await new Promise(r => setTimeout(r, 1000))
  }
  await sendFall()
}

main().catch(console.error)
