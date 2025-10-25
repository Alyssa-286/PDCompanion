// AI Client - small wrapper to call Flask AI microservice
const axios = require('axios')

const AI_BASE = process.env.AI_SERVICE_URL || 'http://localhost:5001'
const TIMEOUT = parseInt(process.env.AI_SERVICE_TIMEOUT || '30000', 10)

const client = axios.create({ baseURL: AI_BASE, timeout: TIMEOUT })

async function predictTremor(features) {
  const { data } = await client.post('/predict/tremor', { features })
  return data
}

async function predictFall(features) {
  const { data } = await client.post('/predict/fall', { features })
  return data
}

async function generateReport(params) {
  const { data } = await client.get('/generateReport', { params })
  return data
}

module.exports = { predictTremor, predictFall, generateReport }
