// Caregiver Dashboard
// Shows: live alerts, assigned patients, weekly reports (placeholders)
export default function CaregiverDashboard() {
  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-lg font-semibold">Live Alerts</h2>
        <div className="mt-3 space-y-2">
          <AlertItem type="tremor" level="moderate" time="Just now" />
          <AlertItem type="status" level="info" time="2m ago" />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Patients</h2>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <PatientCard name="Alex" status="Online" />
          <PatientCard name="Sam" status="Offline" />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Weekly Report</h2>
        <div className="p-4 rounded bg-white border">Report placeholder</div>
      </section>
    </div>
  )
}

function AlertItem({ type, level, time }) {
  return (
    <div className="p-3 bg-white border rounded flex items-center justify-between">
      <div>
        <div className="font-medium capitalize">{type} - {level}</div>
        <div className="text-xs text-gray-500">{time}</div>
      </div>
      <button className="px-2 py-1 text-sm bg-gray-100 rounded">Acknowledge</button>
    </div>
  )
}

function PatientCard({ name, status }) {
  return (
    <div className="p-4 bg-white border rounded">
      <div className="font-semibold">{name}</div>
      <div className="text-sm text-gray-500">{status}</div>
    </div>
  )
}
