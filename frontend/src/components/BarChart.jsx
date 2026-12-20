// Simple horizontal bar chart (no chart library needed)
export default function BarChart({ data = {}, colors = {}, empty = 'No data yet' }) {
  const entries = Object.entries(data);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  if (!entries.length) return <p className="muted">{empty}</p>;
  return (
    <div className="bars">
      {entries.map(([label, value]) => (
        <div className="bar-row" key={label}>
          <span className="bar-label">{label}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(value / max) * 100}%`, background: colors[label] || 'var(--navy-2)' }} />
          </div>
          <span className="bar-value">{value}</span>
        </div>
      ))}
    </div>
  );
}

export const STATUS_COLORS = {
  Pending: '#d97706',
  'Proposal Received': '#2563eb',
  Approved: '#7c3aed',
  'In Progress': '#f28c28',
  Completed: '#16a34a',
  Cancelled: '#dc2626',
};
