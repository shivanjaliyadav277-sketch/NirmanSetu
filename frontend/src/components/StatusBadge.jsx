import { cap } from '../utils/format';

const TONES = {
  pending: 'amber',
  'proposal received': 'blue',
  approved: 'purple',
  'in progress': 'orange',
  completed: 'green',
  cancelled: 'red',
  accepted: 'green',
  rejected: 'red',
  withdrawn: 'grey',
  passed: 'green',
  'needs attention': 'amber',
  failed: 'red',
  open: 'amber',
  'in review': 'blue',
  resolved: 'green',
  verified: 'green',
  unverified: 'amber',
  active: 'green',
  inactive: 'red',
  requested: 'amber',
  confirmed: 'blue',
  shipped: 'purple',
  delivered: 'green',
  closed: 'grey',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').replace(/_/g, ' ').toLowerCase();
  return <span className={`badge badge-${TONES[key] || 'grey'}`}>{label || cap(status)}</span>;
}
