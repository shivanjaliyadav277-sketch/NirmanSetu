import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, MessageSquare, Trash2, XCircle } from 'lucide-react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import ProgressBar from './ProgressBar';
import { Empty, ErrorBox, Field, Loader } from './UI';
import api, { errMsg, fieldErrors } from '../api/client';
import useFetch from '../utils/useFetch';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DesignSection from './DesignSection';
import { dateFmt, dateTimeFmt, inr } from '../utils/format';

const OPEN = ['Pending', 'Proposal Received'];
const STATUSES = ['Pending', 'Proposal Received', 'Approved', 'In Progress', 'Completed', 'Cancelled'];
const today = () => new Date().toISOString().slice(0, 10);

export default function ProjectModal({ projectId, onClose, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(`/projects/${projectId}`);
  const [busy, setBusy] = useState(false);

  const project = data?.project;
  const isOwner = user.role === 'client' && project?.client_id === user.id;
  const isMine = user.role === 'contractor' && project?.contractor_id === user.id;
  const proposals = useFetch(project && (isOwner || user.role === 'admin') ? `/projects/${projectId}/proposals` : null);
  const canSeeInspections =
    project && (['admin', 'government'].includes(user.role) || isOwner || isMine || (user.role === 'architect' && project.architect_id === user.id));
  const inspections = useFetch(canSeeInspections ? `/projects/${projectId}/inspections` : null);

  const refresh = () => {
    reload();
    proposals.reload();
    inspections.reload();
    onChanged?.();
  };

  // Run an API call, show a toast, refresh everything
  const act = async (fn, okMsg, after) => {
    setBusy(true);
    try {
      await fn();
      toast.success(okMsg);
      if (after) after();
      else refresh();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const messageUser = (id) => {
    onClose();
    navigate(`/${user.role}/messages?to=${id}`);
  };

  return (
    <Modal title={project ? project.title : 'Project details'} onClose={onClose} size="lg">
      {loading && !data && <Loader />}
      <ErrorBox text={error} />
      {project && (
        <>
          <div className="row-between">
            <div className="row">
              <StatusBadge status={project.status} />
              <span className="muted small">{project.project_type} · {project.location}</span>
            </div>
            <span className="muted small">Posted {dateFmt(project.created_at)}</span>
          </div>

          <div className="detail-grid">
            <div className="detail-item"><small>Budget</small><b>{inr(project.budget)}</b></div>
            <div className="detail-item"><small>Agreed budget</small><b>{inr(project.agreed_budget)}</b></div>
            <div className="detail-item"><small>Proposals</small><b>{project.proposal_count}</b></div>
            <div className="detail-item"><small>Start date</small><b>{dateFmt(project.start_date)}</b></div>
            <div className="detail-item"><small>Expected completion</small><b>{dateFmt(project.expected_end_date)}</b></div>
            <div className="detail-item"><small>Client</small><b>{project.client_name}</b></div>
            <div className="detail-item"><small>Contractor</small><b>{project.contractor_company || project.contractor_name || 'Not assigned'}</b></div>
            <div className="detail-item"><small>Architect</small><b>{project.architect_name || 'Not assigned'}</b></div>
          </div>

          <p>{project.description}</p>
          {project.images?.length > 0 && (
            <div className="gallery">
              {project.images.map((src) => (
                <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="Project" /></a>
              ))}
            </div>
          )}

          <div className="section-title">Progress</div>
          <ProgressBar value={project.progress} size="lg" />
          {data.progress_history.length > 0 ? (
            <div className="timeline" style={{ marginTop: 16 }}>
              {data.progress_history.map((p) => (
                <div className="tl-item" key={p.id}>
                  <b>{p.progress_percent}% complete</b>
                  <small>{p.updated_by_name} · {dateTimeFmt(p.created_at)}</small>
                  {p.note && <span>{p.note}</span>}
                </div>
              ))}
            </div>
          ) : (
            <p className="muted small" style={{ marginTop: 10 }}>No progress updates yet.</p>
          )}

          {/* ---------- Client: proposals ---------- */}
          {(isOwner || user.role === 'admin') && (
            <>
              <div className="section-title">Proposals received ({proposals.data?.proposals.length ?? 0})</div>
              {proposals.loading && !proposals.data && <Loader />}
              {proposals.data?.proposals.length === 0 && <Empty title="No proposals yet" text="Contractors will send their proposals here." />}
              {proposals.data?.proposals.map((p) => (
                <div key={p.id} className={`proposal-card ${p.status === 'accepted' ? 'accepted' : ''}`}>
                  <div className="proposal-top">
                    <div>
                      <b>{p.company_name || p.contractor_name}</b>{' '}
                      {p.contractor_verified && <span className="badge badge-green">Verified</span>}
                      <div className="muted small">
                        {p.contractor_name}{p.contractor_city ? ` · ${p.contractor_city}` : ''}
                        {p.experience_years ? ` · ${p.experience_years} yrs experience` : ''}
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="proposal-figures">
                    <span>Budget: <b>{inr(p.proposed_budget)}</b></span>
                    <span>Duration: <b>{p.duration_days} days</b></span>
                    <span className="muted small">Sent {dateFmt(p.created_at)}</span>
                  </div>
                  <p style={{ marginBottom: 4 }}>{p.work_description}</p>
                  {p.additional_details && <p className="muted small">{p.additional_details}</p>}
                  {isOwner && (
                    <div className="actions" style={{ marginTop: 10 }}>
                      {p.status === 'pending' && OPEN.includes(project.status) && (
                        <>
                          <button className="btn btn-success btn-sm" disabled={busy}
                            onClick={() => window.confirm('Accept this proposal and assign the contractor? Other proposals will be rejected.') && act(() => api.patch(`/proposals/${p.id}/accept`), 'Proposal accepted. Contractor assigned.')}>
                            <CheckCircle2 size={16} /> Accept
                          </button>
                          <button className="btn btn-outline btn-sm" disabled={busy}
                            onClick={() => window.confirm('Reject this proposal?') && act(() => api.patch(`/proposals/${p.id}/reject`), 'Proposal rejected')}>
                            <XCircle size={16} /> Reject
                          </button>
                        </>
                      )}
                      <button className="btn btn-outline btn-sm" onClick={() => messageUser(p.contractor_id)}><MessageSquare size={16} /> Message</button>
                    </div>
                  )}
                </div>
              ))}
            </>
          )}

          {/* ---------- Contractor: proposal / progress ---------- */}
          {user.role === 'contractor' && data.my_proposal && !isMine && (
            <>
              <div className="section-title">Your proposal</div>
              <div className="proposal-card">
                <div className="proposal-top"><b>{inr(data.my_proposal.proposed_budget)} · {data.my_proposal.duration_days} days</b><StatusBadge status={data.my_proposal.status} /></div>
                <p className="muted small" style={{ margin: 0 }}>{data.my_proposal.work_description}</p>
                {data.my_proposal.status === 'pending' && (
                  <button className="btn btn-outline btn-sm" style={{ marginTop: 10 }} disabled={busy}
                    onClick={() => window.confirm('Withdraw your proposal?') && act(() => api.patch(`/proposals/${data.my_proposal.id}/withdraw`), 'Proposal withdrawn')}>
                    Withdraw proposal
                  </button>
                )}
              </div>
            </>
          )}
          {user.role === 'contractor' && !data.my_proposal && OPEN.includes(project.status) && !project.contractor_id && (
            <ProposalForm projectId={project.id} budget={project.budget} onDone={refresh} />
          )}
          {isMine && ['Approved', 'In Progress'].includes(project.status) && (
            <ProgressForm project={project} onDone={refresh} />
          )}

          {/* ---------- Architect: design proposals and documents ---------- */}
          <DesignSection project={project} onChanged={refresh} />

          {/* ---------- Inspections ---------- */}
          {canSeeInspections && (
            <>
              <div className="section-title">Inspection records</div>
              {inspections.data?.inspections.length === 0 && <p className="muted small">No inspections recorded yet.</p>}
              {inspections.data?.inspections.map((i) => (
                <div className="proposal-card" key={i.id}>
                  <div className="proposal-top"><b>{dateFmt(i.inspection_date)} · {i.officer_name}</b><StatusBadge status={i.result} /></div>
                  <p style={{ margin: 0 }}>{i.remarks}</p>
                </div>
              ))}
            </>
          )}
          {user.role === 'government' && <InspectionForm projectId={project.id} onDone={refresh} />}

          {/* ---------- Owner / admin controls ---------- */}
          {(isOwner || user.role === 'admin') && (
            <>
              <div className="section-title">Manage project</div>
              <div className="row">
                {user.role === 'admin' && <AdminStatus project={project} busy={busy} act={act} />}
                {isOwner && !['Completed', 'Cancelled'].includes(project.status) && (
                  <button className="btn btn-outline btn-sm" disabled={busy}
                    onClick={() => window.confirm('Cancel this project? Pending proposals will be rejected.') && act(() => api.patch(`/projects/${project.id}/status`, { status: 'Cancelled' }), 'Project cancelled')}>
                    Cancel project
                  </button>
                )}
                {(user.role === 'admin' || ['Pending', 'Proposal Received', 'Cancelled'].includes(project.status)) && (
                  <button className="btn btn-danger btn-sm" disabled={busy}
                    onClick={() => window.confirm('Delete this project permanently? This cannot be undone.') && act(() => api.delete(`/projects/${project.id}`), 'Project deleted', () => { onChanged?.(); onClose(); })}>
                    <Trash2 size={15} /> Delete project
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  );
}

function AdminStatus({ project, busy, act }) {
  const [status, setStatus] = useState(project.status);
  return (
    <>
      <select className="input" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <button className="btn btn-navy btn-sm" disabled={busy || status === project.status}
        onClick={() => act(() => api.patch(`/projects/${project.id}/status`, { status }), 'Status updated')}>
        Update status
      </button>
    </>
  );
}

function ProposalForm({ projectId, budget, onDone }) {
  const toast = useToast();
  const [f, setF] = useState({ proposed_budget: '', duration_days: '', work_description: '', additional_details: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrs({});
    try {
      await api.post(`/projects/${projectId}/proposals`, f);
      toast.success('Proposal submitted');
      onDone();
    } catch (err) {
      setErrs(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="section-title">Submit your proposal</div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label="Proposed budget (₹)" required error={errs.proposed_budget} hint={`Client budget: ${inr(budget)}`}>
            <input className="input" type="number" min="1" value={f.proposed_budget} onChange={set('proposed_budget')} required />
          </Field>
          <Field label="Estimated duration (days)" required error={errs.duration_days}>
            <input className="input" type="number" min="1" value={f.duration_days} onChange={set('duration_days')} required />
          </Field>
          <div className="full">
            <Field label="Work description" required error={errs.work_description}>
              <textarea className="input" value={f.work_description} onChange={set('work_description')} placeholder="Explain how you will carry out the work" required />
            </Field>
          </div>
          <div className="full">
            <Field label="Additional details" error={errs.additional_details}>
              <textarea className="input" value={f.additional_details} onChange={set('additional_details')} placeholder="Materials, team size, warranty... (optional)" />
            </Field>
          </div>
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Submitting...' : 'Submit proposal'}</button></div>
      </form>
    </>
  );
}

function ProgressForm({ project, onDone }) {
  const toast = useToast();
  const [value, setValue] = useState(project.progress);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/projects/${project.id}/progress`, { progress_percent: Number(value), note });
      toast.success(Number(value) >= 100 ? 'Project marked as completed' : 'Progress updated');
      setNote('');
      onDone();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="section-title">Update progress</div>
      <form onSubmit={submit}>
        <Field label={`Completion: ${value}%`}>
          <input className="range" type="range" min={project.progress} max="100" step="1" value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <Field label="Note for the client">
          <input className="input" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Foundation completed" />
        </Field>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy || Number(value) === project.progress && !note}>{busy ? 'Saving...' : 'Save progress'}</button>
        </div>
      </form>
    </>
  );
}

function InspectionForm({ projectId, onDone }) {
  const toast = useToast();
  const [f, setF] = useState({ inspection_date: today(), result: 'passed', remarks: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/projects/${projectId}/inspections`, f);
      toast.success('Inspection record saved');
      setF({ ...f, remarks: '' });
      onDone();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="section-title">Record an inspection</div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label="Inspection date" required><input className="input" type="date" value={f.inspection_date} onChange={set('inspection_date')} required /></Field>
          <Field label="Result" required>
            <select className="input" value={f.result} onChange={set('result')}>
              <option value="passed">Passed</option>
              <option value="needs_attention">Needs attention</option>
              <option value="failed">Failed</option>
            </select>
          </Field>
          <div className="full"><Field label="Remarks" required><textarea className="input" value={f.remarks} onChange={set('remarks')} required minLength={5} /></Field></div>
        </div>
        <div className="form-actions"><button className="btn btn-navy" disabled={busy}>{busy ? 'Saving...' : 'Save inspection'}</button></div>
      </form>
    </>
  );
}
