import { useState } from 'react';
import { CheckCircle2, FileText, XCircle } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { Empty, Field, Loader } from './UI';
import api, { errMsg, fieldErrors } from '../api/client';
import useFetch from '../utils/useFetch';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dateFmt, inr } from '../utils/format';

/**
 * Architect side of the project popup:
 *  - client / admin: design proposals (client accepts or rejects) and shared documents
 *  - architect: send a design proposal, or see documents once assigned
 *  - assigned contractor: shared documents
 */
export default function DesignSection({ project, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const isOwner = user.role === 'client' && project.client_id === user.id;
  const isAdmin = user.role === 'admin';
  const isArchitect = user.role === 'architect';
  const assignedArchitect = isArchitect && project.architect_id === user.id;
  const assignedContractor = user.role === 'contractor' && project.contractor_id === user.id;
  const closed = ['Completed', 'Cancelled'].includes(project.status);

  const proposals = useFetch(isOwner || isAdmin ? `/projects/${project.id}/design-proposals` : null);
  const mine = useFetch(isArchitect && !project.architect_id ? '/design-proposals/mine' : null);
  const docs = useFetch(isOwner || isAdmin || assignedArchitect || assignedContractor ? `/projects/${project.id}/designs` : null);
  const myProposal = mine.data?.proposals.find((p) => p.project_id === project.id);

  const refresh = () => {
    proposals.reload();
    mine.reload();
    docs.reload();
    onChanged?.();
  };

  const act = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      toast.success(okMsg);
      refresh();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const showProposals = isOwner || isAdmin;
  const showForm = isArchitect && !project.architect_id && !closed && mine.data && !myProposal;
  const showDocs = docs.data !== null || docs.loading;
  if (!showProposals && !showForm && !myProposal && !showDocs) return null;

  return (
    <>
      {showProposals && (
        <>
          <div className="section-title">Design proposals ({proposals.data?.proposals.length ?? 0})</div>
          {proposals.loading && !proposals.data && <Loader />}
          {proposals.data?.proposals.length === 0 && <Empty title="No design proposals" text="Architects can send their design proposals for this project." />}
          {proposals.data?.proposals.map((p) => (
            <div key={p.id} className={`proposal-card ${p.status === 'accepted' ? 'accepted' : ''}`}>
              <div className="proposal-top">
                <div>
                  <b>{p.title}</b>
                  <div className="muted small">{p.firm_name || p.architect_name}{p.experience_years ? ` · ${p.experience_years} yrs experience` : ''}{p.architect_city ? ` · ${p.architect_city}` : ''}</div>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="proposal-figures"><span>Fee: <b>{inr(p.proposed_fee)}</b></span><span>Duration: <b>{p.duration_days} days</b></span><span className="muted small">Sent {dateFmt(p.created_at)}</span></div>
              <p style={{ marginBottom: 4 }}>{p.description}</p>
              {isOwner && p.status === 'pending' && !project.architect_id && (
                <div className="actions" style={{ marginTop: 10 }}>
                  <button className="btn btn-success btn-sm" disabled={busy}
                    onClick={() => window.confirm('Accept this design proposal and assign the architect?') && act(() => api.patch(`/design-proposals/${p.id}/accept`), 'Design proposal accepted. Architect assigned.')}>
                    <CheckCircle2 size={16} /> Accept
                  </button>
                  <button className="btn btn-outline btn-sm" disabled={busy}
                    onClick={() => window.confirm('Reject this design proposal?') && act(() => api.patch(`/design-proposals/${p.id}/reject`), 'Design proposal rejected')}>
                    <XCircle size={16} /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </>
      )}

      {isArchitect && myProposal && !project.architect_id && (
        <>
          <div className="section-title">Your design proposal</div>
          <div className="proposal-card">
            <div className="proposal-top"><b>{myProposal.title} · {inr(myProposal.proposed_fee)} · {myProposal.duration_days} days</b><StatusBadge status={myProposal.status} /></div>
            <p className="muted small" style={{ margin: 0 }}>{myProposal.description}</p>
            {myProposal.status === 'pending' && (
              <button className="btn btn-outline btn-sm" style={{ marginTop: 10 }} disabled={busy}
                onClick={() => window.confirm('Withdraw your design proposal?') && act(() => api.patch(`/design-proposals/${myProposal.id}/withdraw`), 'Design proposal withdrawn')}>
                Withdraw proposal
              </button>
            )}
          </div>
        </>
      )}
      {showForm && <DesignProposalForm projectId={project.id} budget={project.budget} onDone={refresh} />}

      {showDocs && (
        <>
          <div className="section-title">Design documents</div>
          {docs.loading && !docs.data && <Loader />}
          {docs.data?.designs.length === 0 && <p className="muted small">No design documents shared yet.</p>}
          {docs.data?.designs.map((d) => (
            <div className="proposal-card" key={d.id}>
              <div className="proposal-top">
                <b><FileText size={15} style={{ verticalAlign: '-2px' }} /> {d.title}</b>
                <a className="btn btn-outline btn-sm" href={d.url} target="_blank" rel="noreferrer">Open</a>
              </div>
              <p className="muted small" style={{ margin: 0 }}>{d.architect_name} · {dateFmt(d.created_at)}{d.description ? ` · ${d.description}` : ''}</p>
            </div>
          ))}
        </>
      )}
    </>
  );
}

function DesignProposalForm({ projectId, budget, onDone }) {
  const toast = useToast();
  const [f, setF] = useState({ title: '', description: '', proposed_fee: '', duration_days: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrs({});
    try {
      await api.post(`/projects/${projectId}/design-proposals`, f);
      toast.success('Design proposal submitted');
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
      <div className="section-title">Send a design proposal</div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <div className="full"><Field label="Proposal title" required error={errs.title}><input className="input" value={f.title} onChange={set('title')} required minLength={3} placeholder="e.g. Modern 2-storey villa design" /></Field></div>
          <Field label="Design fee (₹)" required error={errs.proposed_fee} hint={`Project budget: ${inr(budget)}`}><input className="input" type="number" min="1" value={f.proposed_fee} onChange={set('proposed_fee')} required /></Field>
          <Field label="Duration (days)" required error={errs.duration_days}><input className="input" type="number" min="1" value={f.duration_days} onChange={set('duration_days')} required /></Field>
          <div className="full"><Field label="Design description" required error={errs.description}><textarea className="input" value={f.description} onChange={set('description')} required minLength={10} placeholder="Describe your design approach, drawings you will deliver..." /></Field></div>
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Submitting...' : 'Submit design proposal'}</button></div>
      </form>
    </>
  );
}
