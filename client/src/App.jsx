import { useState } from 'react'
import PatientDashboard from './components/PatientDashboard'
import CaregiverDashboard from './components/CaregiverDashboard'
import Login from './pages/Login'

// Minimal app shell with a simple role switcher for demo purposes.
// Replace with proper routing (e.g., react-router) if you have time.
export default function App() {
  const [role, setRole] = useState('patient') // 'patient' | 'caregiver'
  const [authed, setAuthed] = useState(false)

  if (!authed) {
    return <Login onLogin={(r) => { setRole(r); setAuthed(true) }} />
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-800">PD SafeCap</h1>
          <div className="space-x-2">
            <button className={`px-3 py-1 rounded ${role==='patient'?'bg-brand-500 text-white':'bg-gray-200'}`} onClick={() => setRole('patient')}>Patient</button>
            <button className={`px-3 py-1 rounded ${role==='caregiver'?'bg-brand-500 text-white':'bg-gray-200'}`} onClick={() => setRole('caregiver')}>Caregiver</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        {role === 'patient' ? <PatientDashboard /> : <CaregiverDashboard />}
      </main>
    </div>
  )
}
