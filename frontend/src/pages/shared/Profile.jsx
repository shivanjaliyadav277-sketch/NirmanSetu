import { useEffect, useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import { ErrorBox, Field, Loader, PageHead } from '../../components/UI';
import { ROLE_LABEL } from '../../utils/format';

// Role-specific profile fields: [key, label, type]
const FIELDS = {
  client: [['organization', 'Organization'], ['address', 'Address']],
  contractor: [['company_name', 'Company name'], ['specialization', 'Specialization'], ['experience_years', 'Years of experience', 'number'], ['license_no', 'License number'], ['bio', 'About you', 'textarea']],
  architect: [['firm_name', 'Firm name'], ['specialization', 'Specialization'], ['experience_years', 'Years of experience', 'number'], ['registration_no', 'Registration number'], ['bio', 'About you', 'textarea']],
  worker: [['skill', 'Main skill'], ['skills_detail', 'Skills & experience details', 'textarea'], ['experience_years', 'Years of experience', 'number'], ['daily_wage', 'Daily wage (₹)', 'number'], ['availability', 'Availability', 'select']],
  supplier: [['business_name', 'Business name'], ['gst_no', 'GST number'], ['address', 'Business address'], ['description', 'About your business', 'textarea']],
  government: [['department', 'Department'], ['designation', 'Designation'], ['employee_id', 'Employee ID']],
  admin: [],
};

export default function Profile() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/profile');
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (data) {
      const p = data.profile;
      setF({ name: p.name, phone: p.phone || '', city: p.city || '', state: p.state || '', profile: { ...p.profile } });
    }
  }, [data]);

  if (loading && !data) return <Loader />;
  if (error) return <ErrorBox text={error} />;
  if (!f) return null;
  const p = data.profile;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setP = (k) => (e) => setF({ ...f, profile: { ...f.profile, [k]: e.target.value } });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/profile', f);
      toast.success('Profile updated');
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    setPwBusy(true);
    try {
      await api.put('/profile/password', pw);
      toast.success('Password changed');
      setPw({ current_password: '', new_password: '' });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Profile" subtitle="Manage your personal and professional details." />
      <div className="grid profile-grid">
        <form className="card" onSubmit={save}>
          <div className="card-title">
            <h3>{ROLE_LABEL[p.role]} details</h3>
            {p.role !== 'client' && p.role !== 'admin' && (
              p.is_verified ? <span className="badge badge-green"><BadgeCheck size={13} style={{ verticalAlign: '-2px' }} /> Verified</span> : <span className="badge badge-amber">Awaiting verification</span>
            )}
          </div>
          <div className="form-grid">
            <Field label="Full name" required><input className="input" value={f.name} onChange={set('name')} required /></Field>
            <Field label="Email" hint="Email cannot be changed"><input className="input" value={p.email} disabled /></Field>
            <Field label="Phone"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
            <Field label="City"><input className="input" value={f.city} onChange={set('city')} /></Field>
            <Field label="State"><input className="input" value={f.state} onChange={set('state')} /></Field>
            {FIELDS[p.role].map(([key, label, type]) => (
              <div key={key} className={type === 'textarea' ? 'full' : ''}>
                <Field label={label}>
                  {type === 'textarea' ? (
                    <textarea className="input" value={f.profile[key] ?? ''} onChange={setP(key)} />
                  ) : type === 'select' ? (
                    <select className="input" value={f.profile[key] || 'available'} onChange={setP(key)}><option value="available">Available</option><option value="busy">Busy</option></select>
                  ) : (
                    <input className="input" type={type || 'text'} min={type === 'number' ? 0 : undefined} value={f.profile[key] ?? ''} onChange={setP(key)} />
                  )}
                </Field>
              </div>
            ))}
          </div>
          <div className="form-actions"><button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button></div>
        </form>

        <form className="card" onSubmit={changePw}>
          <h3>Change password</h3>
          <Field label="Current password" required><input className="input" type="password" autoComplete="current-password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} required /></Field>
          <Field label="New password" required hint="At least 8 characters"><input className="input" type="password" autoComplete="new-password" minLength={8} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} required /></Field>
          <button className="btn btn-navy btn-block" disabled={pwBusy}>{pwBusy ? 'Updating...' : 'Update password'}</button>
        </form>
      </div>
    </>
  );
}
