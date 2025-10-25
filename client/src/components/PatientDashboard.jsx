import TremorChart from './charts/TremorChart'

// Patient Dashboard
// Shows: quick stats, tremor chart, medication reminders (placeholder)
export default function PatientDashboard() {
  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-lg font-semibold">Today at a glance</h2>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Tremor Level" value="Mild" />
          <StatCard label="Falls (7d)" value="0" />
          <StatCard label="Medications Logged" value="2" />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Tremor (live)</h2>
        <TremorChart />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Reminders</h2>
        <div className="p-4 rounded bg-white border">Medication at 2:00 PM (placeholder)</div>
      </section>
    </div>
  )
}

function StatCard({ label, value }) {
  return (
    <div className="p-4 rounded bg-white border">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  )
}
