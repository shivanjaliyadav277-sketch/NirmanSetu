import { useState } from 'react';
import { Briefcase, MapPin } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Field, Loader, PageHead } from '../../components/UI';
import { inr } from '../../utils/format';

export default function BrowseWork() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [applyTo, setApplyTo] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useFetch(`/work-openings?q=${encodeURIComponent(q)}`);

  const apply = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/work-openings/${applyTo.id}/apply`, { message });
      toast.success('Application sent to the contractor');
      setApplyTo(null);
      setMessage('');
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Available Work" subtitle="Openings posted by contractors for running projects." />
      <div className="filters"><input className="input" placeholder="Search by work, skill or location" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.openings.length === 0 && <div className="card"><Empty icon={Briefcase} title="No work available" text="New openings appear here when contractors hire for their projects." /></div>}
      <div className="grid grid-3">
        {data?.openings.map((o) => (
          <div className="card" key={o.id}>
            <div className="row-between"><h4 style={{ margin: 0 }}>{o.title}</h4><span className="badge badge-blue">{o.skill_required}</span></div>
            <p className="muted small" style={{ margin: '6px 0' }}><MapPin size={13} style={{ verticalAlign: '-2px' }} /> {o.project_title} · {o.project_location}</p>
            <p className="small" style={{ minHeight: 36 }}>{o.description || 'No extra details.'}</p>
            <div className="row-between"><b style={{ fontSize: 18 }}>{inr(o.daily_wage)} <span className="muted small">/ day</span></b><span className="muted small">{o.workers_needed} needed</span></div>
            <p className="muted small">By {o.company_name || o.contractor_name}</p>
            {o.my_status ? <div className="row-between"><span className="muted small">Your application</span><StatusBadge status={o.my_status} /></div>
              : <button className="btn btn-primary btn-block" onClick={() => setApplyTo(o)}>Apply for this work</button>}
          </div>
        ))}
      </div>
      {applyTo && (
        <Modal title={`Apply: ${applyTo.title}`} onClose={() => setApplyTo(null)}>
          <form onSubmit={apply}>
            <p className="muted small">{applyTo.project_title} · {inr(applyTo.daily_wage)} per day</p>
            <Field label="Message to the contractor" hint="Mention your experience and when you can start (optional)">
              <textarea className="input" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} />
            </Field>
            <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Sending...' : 'Send application'}</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
