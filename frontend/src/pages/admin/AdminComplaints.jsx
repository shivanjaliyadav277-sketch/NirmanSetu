import { useState } from 'react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Field, Loader, PageHead, Tabs } from '../../components/UI';
import { ROLE_LABEL, dateFmt } from '../../utils/format';

function ComplaintCard({ c, onSaved }) {
  const toast = useToast();
  const [status, setStatus] = useState(c.status);
  const [resp, setResp] = useState(c.admin_response || '');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await api.patch(`/complaints/${c.id}`, { status, admin_response: resp });
      toast.success('Complaint updated');
      onSaved();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <div className="row-between">
        <div><b>{c.subject}</b><div className="muted small">{c.user_name} ({ROLE_LABEL[c.user_role]}) · {dateFmt(c.created_at)}{c.project_title ? ` · Project: ${c.project_title}` : ''}</div></div>
        <StatusBadge status={c.status} />
      </div>
      <p style={{ marginTop: 10 }}>{c.description}</p>
      <div className="form-grid">
        <Field label="Status"><select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open</option><option value="in_review">In review</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option>
        </select></Field>
        <Field label="Response to user"><input className="input" value={resp} maxLength={500} onChange={(e) => setResp(e.target.value)} /></Field>
      </div>
      <button className="btn btn-navy btn-sm" disabled={busy} onClick={save}>{busy ? 'Saving...' : 'Save'}</button>
    </div>
  );
}

export default function AdminComplaints() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch(`/complaints?status=${status}`);
  return (
    <>
      <PageHead title="Complaints" subtitle="Review and resolve complaints raised by users." />
      <Tabs value={status} onChange={setStatus} tabs={[
        { value: '', label: 'All' }, { value: 'open', label: 'Open' }, { value: 'in_review', label: 'In review' }, { value: 'resolved', label: 'Resolved' }, { value: 'rejected', label: 'Rejected' },
      ]} />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.complaints.length === 0 && <div className="card"><Empty title="No complaints" text="Complaints raised by users will appear here." /></div>}
      <div className="stack">{data?.complaints.map((c) => <ComplaintCard key={`${c.id}-${c.updated_at}`} c={c} onSaved={reload} />)}</div>
    </>
  );
}
