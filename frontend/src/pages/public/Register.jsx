import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { HardHat, Landmark, Ruler, ShoppingBag, User, Wrench } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { errMsg, fieldErrors } from '../../api/client';
import { ErrorBox, Field } from '../../components/UI';

const ROLES = [
  ['client', 'Client', User],
  ['contractor', 'Contractor', HardHat],
  ['architect', 'Architect', Ruler],
  ['worker', 'Worker', Wrench],
  ['supplier', 'Supplier', ShoppingBag],
  ['government', 'Govt. Officer', Landmark],
];

// Extra (optional) profile fields per role
const EXTRA = {
  client: [['organization', 'Organization / company']],
  contractor: [['company_name', 'Company name'], ['specialization', 'Specialization'], ['experience_years', 'Years of experience', 'number']],
  architect: [['firm_name', 'Firm name'], ['specialization', 'Specialization'], ['experience_years', 'Years of experience', 'number']],
  worker: [['skill', 'Main skill (e.g. Mason)'], ['experience_years', 'Years of experience', 'number']],
  supplier: [['business_name', 'Business name']],
  government: [['department', 'Department'], ['designation', 'Designation']],
};

export default function Register() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [role, setRole] = useState('client');
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', phone: '', city: '' });
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const local = {};
    if (f.password.length < 8) local.password = 'Password must be at least 8 characters';
    if (f.password !== f.confirm) local.confirm = 'Passwords do not match';
    setErrs(local);
    if (Object.keys(local).length) return;

    setBusy(true);
    try {
      const { confirm, ...payload } = f;
      const data = await register({ ...payload, role });
      toast.success(data.message);
      navigate(`/${data.user.role}`, { replace: true });
    } catch (err) {
      setErrs(fieldErrors(err));
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card wide" onSubmit={submit}>
        <h2>Create your account</h2>
        <p className="muted">Choose how you will use NirmanSetu.</p>
        <div className="role-picker">
          {ROLES.map(([value, label, Icon]) => (
            <button type="button" key={value} className={`role-opt ${role === value ? 'active' : ''}`} onClick={() => setRole(value)}>
              <Icon size={22} /> {label}
            </button>
          ))}
        </div>
        {role !== 'client' && (
          <div className="alert alert-info">Professional and officer accounts are verified by the administrator after registration.</div>
        )}
        <ErrorBox text={error} />
        <div className="form-grid">
          <Field label="Full name" required error={errs.name}><input className="input" value={f.name} onChange={set('name')} required /></Field>
          <Field label="Email" required error={errs.email}><input className="input" type="email" autoComplete="email" value={f.email} onChange={set('email')} required /></Field>
          <Field label="Password" required error={errs.password} hint="At least 8 characters"><input className="input" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} required /></Field>
          <Field label="Confirm password" required error={errs.confirm}><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} required /></Field>
          <Field label="Phone" error={errs.phone}><input className="input" value={f.phone} onChange={set('phone')} placeholder="e.g. 9876543210" /></Field>
          <Field label="City" error={errs.city}><input className="input" value={f.city} onChange={set('city')} /></Field>
          {EXTRA[role].map(([key, label, type]) => (
            <Field key={key} label={label} error={errs[key]}>
              <input className="input" type={type || 'text'} min={type === 'number' ? 0 : undefined} value={f[key] || ''} onChange={set(key)} />
            </Field>
          ))}
        </div>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
        <p className="center muted" style={{ marginTop: 18, marginBottom: 0 }}>Already registered? <Link to="/login" style={{ color: 'var(--orange-d)', fontWeight: 600 }}>Login</Link></p>
      </form>
    </div>
  );
}
