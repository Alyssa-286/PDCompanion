import axios from 'axios'

// Centralized API client
// - Reads baseURL from Vite env (VITE_API_URL)
// - Add interceptors for auth token if you implement login

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  timeout: 15000,
})

// Example: set auth header (once you have a JWT)
// api.interceptors.request.use((config) => {
//   const token = localStorage.getItem('token')
//   if (token) config.headers.Authorization = `Bearer ${token}`
//   return config
// })

export async function getHealth() {
  const { data } = await api.get('/health')
  return data
}
