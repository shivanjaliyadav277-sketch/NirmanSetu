import { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Field, Loader, PageHead } from '../../components/UI';
import { dateFmt, inr } from '../../utils/format';

/** Contractor hires workers: post openings for assigned projects and review applicants. */
export default function ContractorWorkforce() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/work-openings');
  const [form, setForm] = useState(false);
  const [viewing, setViewing] = useState(null);

  const toggle = async (o) => {
    try {
      await api.patch(`/work-openings/${o.id}/status`, { status: o.status === 'open' ? 'closed' : 'open' });
      toast.success(o.status === 'open' ? 'Opening closed' : 'Opening reopened');
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHead title="Workforce" subtitle="Hire workers for your assigned projects and review their applications.">
        <button className="btn btn-primary" onClick={() => setForm(true)}><Plus size={18} /> Post Work Opening</button>
      </PageHead>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.openings.length === 0 && <div className="card"><Empty icon={Users} title="No openings yet" text="Post an opening for one of your running projects. Workers can then apply." /></div>}
      {data?.openings.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Opening</th><th>Project</th><th>Wage</th><th>Hired</th><th>Applicants</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.openings.map((o) => (
                <tr key={o.id}>
                  <td><div className="cell-title">{o.title}</div><div className="cell-sub">{o.skill_required} · posted {dateFmt(o.created_at)}</div></td>
                  <td>{o.project_title}</td>
                  <td>{inr(o.daily_wage)} / day</td>
                  <td>{o.hired} / {o.workers_needed}</td>
                  <td>{o.applicants}{o.pending_applicants > 0 && <span className="badge badge-amber" style={{ marginLeft: 6 }}>{o.pending_applicants} new</span>}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td><div className="actions">
                    <button className="btn btn-navy btn-sm" onClick={() => setViewing(o)}>Applicants</button>
                    <button className="btn btn-outline btn-sm" onClick={() => toggle(o)}>{o.status === 'open' ? 'Close' : 'Reopen'}</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && <OpeningForm onClose={() => setForm(false)} onSaved={() => { setForm(false); reload(); }} />}
      {viewing && <Applicants opening={viewing} onClose={() => setViewing(null)} onChanged={reload} />}
    </>
  );
}

function OpeningForm({ onClose, onSaved }) {
  const toast = useToast();
  const projects = useFetch('/projects?limit=100');
  const active = projects.data?.projects.filter((p) => ['Approved', 'In Progress'].includes(p.status)) || [];
  const [f, setF] = useState({ project_id: '', title: '', skill_required: '', workers_needed: 1, daily_wage: '', description: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrs({});
    try {
      await api.post('/work-openings', f);
      toast.success('Work opening posted');
      onSaved();
    } catch (err) {
      setErrs(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Post work opening" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <div className="full">
            <Field label="Project" required error={errs.project_id} hint={projects.data && active.length === 0 ? 'You need an approved or running project first' : undefined}>
              <select className="input" value={f.project_id} onChange={set('project_id')} required>
                <option value="">Select a project</option>
                {active.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Work title" required error={errs.title}><input className="input" value={f.title} onChange={set('title')} required minLength={3} placeholder="e.g. Mason for facade work" /></Field>
          <Field label="Skill required" required error={errs.skill_required}><input className="input" value={f.skill_required} onChange={set('skill_required')} required placeholder="e.g. Mason" /></Field>
          <Field label="Workers needed" required error={errs.workers_needed}><input className="input" type="number" min="1" value={f.workers_needed} onChange={set('workers_needed')} required /></Field>
          <Field label="Daily wage (₹)" required error={errs.daily_wage}><input className="input" type="number" min="1" value={f.daily_wage} onChange={set('daily_wage')} required /></Field>
          <div className="full"><Field label="Details" error={errs.description}><textarea className="input" value={f.description} onChange={set('description')} maxLength={1000} /></Field></div>
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Posting...' : 'Post opening'}</button></div>
      </form>
    </Modal>
  );
}

function Applicants({ opening, onClose, onChanged }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/work-openings/${opening.id}/applications`);

  const decide = async (a, status) => {
    try {
      await api.patch(`/work-applications/${a.id}/decision`, { status });
      toast.success(`Application ${status}`);
      reload();
      onChanged();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <Modal title={`Applicants: ${opening.title}`} onClose={onClose} size="lg">
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.applications.length === 0 && <Empty title="No applications yet" text="Workers will appear here once they apply." />}
      {data?.applications.map((a) => (
        <div className="proposal-card" key={a.id}>
          <div className="proposal-top">
            <div>
              <b>{a.worker_name}</b>
              <div className="muted small">{a.skill || 'Skill not added'}{a.experience_years ? ` · ${a.experience_years} yrs` : ''}{a.worker_city ? ` · ${a.worker_city}` : ''}{a.worker_phone ? ` · ${a.worker_phone}` : ''}</div>
            </div>
            <StatusBadge status={a.status} />
          </div>
          {a.message && <p style={{ margin: '6px 0' }}>“{a.message}”</p>}
          {a.skills_detail && <p className="muted small" style={{ margin: '4px 0' }}>{a.skills_detail}</p>}
          {a.status === 'pending' && (
            <div className="actions" style={{ marginTop: 8 }}>
              <button className="btn btn-success btn-sm" onClick={() => decide(a, 'accepted')}>Accept</button>
              <button className="btn btn-outline btn-sm" onClick={() => decide(a, 'rejected')}>Reject</button>
            </div>
          )}
        </div>
      ))}
    </Modal>
  );
}
