import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useEffect, useState } from 'react'
import { socket } from '../../services/socket'

// Minimal live chart example using Recharts.
// For real data, subscribe to Socket.io events and update state.
export default function TremorChart() {
  const [data, setData] = useState(() => mockPoints())

  useEffect(() => {
    // Example: listen for 'sensor-update' from backend
    // socket.on('sensor-update', ({ event }) => {
    //   const value = event?.features?.rms || Math.random() * 0.5
    //   pushPoint(value)
    // })
    // return () => socket.off('sensor-update')

    const id = setInterval(() => pushPoint(Math.random() * 0.6), 1000)
    return () => clearInterval(id)
  }, [])

  const pushPoint = (value) => {
    setData((prev) => {
      const next = [...prev, { t: prev.length, value: Number(value.toFixed(3)) }]
      return next.slice(-40) // keep last 40 points
    })
  }

  return (
    <div className="p-4 bg-white border rounded">
      <div className="text-sm text-gray-500 mb-2">RMS amplitude (demo data)</div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="t" hide />
            <YAxis domain={[0, 1]} />
            <Tooltip />
            <Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function mockPoints(n = 20) {
  return Array.from({ length: n }).map((_, i) => ({ t: i, value: Math.random() * 0.5 }))
}
