import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { errMsg } from '../../api/client';
import { ErrorBox, Field } from '../../components/UI';

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { user: u } = await login(f.email.trim(), f.password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}!`);
      const from = location.state?.from;
      navigate(from && from.startsWith(`/${u.role}`) ? from : `/${u.role}`, { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h2>Welcome back</h2>
        <p className="muted">Login to your NirmanSetu account.</p>
        <ErrorBox text={error} />
        <Field label="Email" required><input className="input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
        <Field label="Password" required><input className="input" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></Field>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? 'Logging in...' : 'Login'}</button>
        <p className="center muted" style={{ marginTop: 18, marginBottom: 0 }}>New to NirmanSetu? <Link to="/register" style={{ color: 'var(--orange-d)', fontWeight: 600 }}>Create an account</Link></p>
      </form>
    </div>
  );
}
