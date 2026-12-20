import { useState } from 'react';
import { ClipboardCheck, Plus } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Field, Loader, PageHead, Tabs } from '../../components/UI';
import { dateFmt } from '../../utils/format';

const today = () => new Date().toISOString().slice(0, 10);

function NewInspection({ onClose, onSaved }) {
  const toast = useToast();
  const projects = useFetch('/projects?limit=100');
  const [f, setF] = useState({ project_id: '', inspection_date: today(), result: 'passed', remarks: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { project_id, ...body } = f;
      await api.post(`/projects/${project_id}/inspections`, body);
      toast.success('Inspection record saved');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Record inspection" onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Project" required>
          <select className="input" value={f.project_id} onChange={set('project_id')} required>
            <option value="">Select a project</option>
            {projects.data?.projects.filter((p) => p.status !== 'Cancelled').map((p) => <option key={p.id} value={p.id}>{p.title} — {p.location}</option>)}
          </select>
        </Field>
        <div className="form-grid">
          <Field label="Inspection date" required><input className="input" type="date" value={f.inspection_date} onChange={set('inspection_date')} required /></Field>
          <Field label="Result" required>
            <select className="input" value={f.result} onChange={set('result')}><option value="passed">Passed</option><option value="needs_attention">Needs attention</option><option value="failed">Failed</option></select>
          </Field>
        </div>
        <Field label="Remarks" required><textarea className="input" value={f.remarks} onChange={set('remarks')} required minLength={5} placeholder="Observations, safety issues, recommendations..." /></Field>
        <div className="form-actions"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-navy" disabled={busy}>{busy ? 'Saving...' : 'Save record'}</button></div>
      </form>
    </Modal>
  );
}

export default function GovInspections() {
  const [result, setResult] = useState('');
  const [adding, setAdding] = useState(false);
  const { data, loading, error, reload } = useFetch(`/inspections?result=${result}`);

  return (
    <>
      <PageHead title="Inspection Records" subtitle="Site inspections recorded by government officers.">
        <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={18} /> Record inspection</button>
      </PageHead>
      <Tabs value={result} onChange={setResult} tabs={[{ value: '', label: 'All' }, { value: 'passed', label: 'Passed' }, { value: 'needs_attention', label: 'Needs attention' }, { value: 'failed', label: 'Failed' }]} />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.inspections.length === 0 && <div className="card"><Empty icon={ClipboardCheck} title="No inspection records" text="Record the first inspection for a project." /></div>}
      {data?.inspections.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Project</th><th>Result</th><th>Remarks</th><th>Officer</th></tr></thead>
            <tbody>{data.inspections.map((i) => (
              <tr key={i.id}><td>{dateFmt(i.inspection_date)}</td>
                <td><div className="cell-title">{i.project_title}</div><div className="cell-sub">{i.project_location}</div></td>
                <td><StatusBadge status={i.result} /></td><td style={{ maxWidth: 340 }}>{i.remarks}</td><td>{i.officer_name}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {adding && <NewInspection onClose={() => setAdding(false)} onSaved={reload} />}
    </>
  );
}
