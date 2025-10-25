import { io } from 'socket.io-client'

// Socket.io client
// - Connects to backend WebSocket server
// - Use rooms: socket.emit('join-patient-room', patientId)

export const socket = io(import.meta.env.VITE_WS_URL || 'http://localhost:5000', {
  transports: ['websocket'],
  autoConnect: true,
  reconnection: true,
})
