import { useState } from 'react'

// Super-minimal login stub
// - Not secure, just switches role for demo
export default function Login({ onLogin }) {
  const [role, setRole] = useState('patient')

  return (
    <div className="min-h-screen grid place-items-center bg-gray-50">
      <div className="w-full max-w-sm p-6 bg-white rounded shadow-sm border">
        <h1 className="text-xl font-semibold mb-4">Login (Demo)</h1>
        <label className="block text-sm mb-1">Role</label>
        <select className="w-full border rounded px-3 py-2 mb-4" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="patient">Patient</option>
          <option value="caregiver">Caregiver</option>
        </select>
        <button className="w-full bg-brand-500 text-white rounded px-3 py-2" onClick={() => onLogin(role)}>Continue</button>
        <p className="text-xs text-gray-500 mt-3">This is a placeholder. Replace with real auth using the backend.</p>
      </div>
    </div>
  )
}
