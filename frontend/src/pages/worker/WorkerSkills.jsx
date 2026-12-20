import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import { ErrorBox, Field, Loader, PageHead } from '../../components/UI';

/** The worker's skills, experience, expected wage and availability (stored in worker_profiles). */
export default function WorkerSkills() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/profile');
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setF({ skill: '', skills_detail: '', experience_years: '', daily_wage: '', availability: 'available', ...data.profile.profile });
  }, [data]);

  if (loading && !data) return <Loader />;
  if (error) return <ErrorBox text={error} />;
  if (!f) return null;
  const p = data.profile;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put('/profile', { name: p.name, phone: p.phone || '', city: p.city || '', state: p.state || '', profile: f });
      toast.success('Skills and experience saved');
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Skills & Experience" subtitle="Contractors see this when you apply for work." />
      <form className="card" onSubmit={save}>
        <div className="form-grid">
          <Field label="Main skill" hint="e.g. Mason, Electrician, Plumber"><input className="input" value={f.skill ?? ''} onChange={set('skill')} maxLength={120} /></Field>
          <Field label="Years of experience"><input className="input" type="number" min="0" max="80" value={f.experience_years ?? ''} onChange={set('experience_years')} /></Field>
          <Field label="Expected daily wage (₹)"><input className="input" type="number" min="0" value={f.daily_wage ?? ''} onChange={set('daily_wage')} /></Field>
          <Field label="Availability">
            <select className="input" value={f.availability || 'available'} onChange={set('availability')}><option value="available">Available for work</option><option value="busy">Busy</option></select>
          </Field>
          <div className="full"><Field label="Skills and experience details"><textarea className="input" value={f.skills_detail ?? ''} onChange={set('skills_detail')} placeholder="Types of work you have done, tools you use, certificates..." /></Field></div>
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button></div>
      </form>
    </>
  );
}
