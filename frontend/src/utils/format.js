export const inr = (n) =>
  n === null || n === undefined || n === ''
    ? '—'
    : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

/** 12500000 -> "₹1.25 Cr", 850000 -> "₹8.5 L" */
export const shortInr = (n) => {
  if (n === null || n === undefined) return '—';
  if (n >= 1e7) return `₹${+(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${+(n / 1e5).toFixed(2)} L`;
  return inr(n);
};

export const dateFmt = (d) => {
  if (!d) return '—';
  const dt = new Date(String(d).replace(' ', 'T'));
  return Number.isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const dateTimeFmt = (d) => {
  if (!d) return '—';
  const dt = new Date(String(d).replace(' ', 'T'));
  return Number.isNaN(dt.getTime())
    ? '—'
    : dt.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export const cap = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1).replace(/_/g, ' ') : '');

export const ROLE_LABEL = {
  client: 'Client',
  contractor: 'Contractor',
  architect: 'Architect',
  worker: 'Worker',
  supplier: 'Supplier',
  government: 'Government Officer',
  admin: 'Admin',
};

export const imgUrl = (p) => p || null;
