import { useState } from 'react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import ProjectModal from '../../components/ProjectModal';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Loader, PageHead, Tabs } from '../../components/UI';
import { dateFmt, inr } from '../../utils/format';

export default function MyProposals() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = useFetch(`/proposals/mine?status=${status}`);

  const withdraw = async (p) => {
    if (!window.confirm('Withdraw this proposal?')) return;
    try {
      await api.patch(`/proposals/${p.id}/withdraw`);
      toast.success('Proposal withdrawn');
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHead title="My Proposals" subtitle="Track the proposals you sent to clients." />
      <Tabs value={status} onChange={setStatus} tabs={[
        { value: '', label: 'All' }, { value: 'pending', label: 'Pending' }, { value: 'accepted', label: 'Accepted' },
        { value: 'rejected', label: 'Rejected' }, { value: 'withdrawn', label: 'Withdrawn' },
      ]} />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.proposals.length === 0 && <div className="card"><Empty title="No proposals here" text="Browse open projects and send your first proposal." /></div>}
      {data?.proposals.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Project</th><th>My budget</th><th>Duration</th><th>Sent on</th><th>Proposal</th><th>Project status</th><th /></tr></thead>
            <tbody>
              {data.proposals.map((p) => (
                <tr key={p.id}>
                  <td><div className="cell-title">{p.project_title}</div><div className="cell-sub">{p.project_location}</div></td>
                  <td>{inr(p.proposed_budget)}<div className="cell-sub">Client: {inr(p.project_budget)}</div></td>
                  <td>{p.duration_days} days</td>
                  <td>{dateFmt(p.created_at)}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td><StatusBadge status={p.project_status} /></td>
                  <td><div className="actions">
                    <button className="btn btn-outline btn-sm" onClick={() => setOpenId(p.project_id)}>View</button>
                    {p.status === 'pending' && <button className="btn btn-outline btn-sm" onClick={() => withdraw(p)}>Withdraw</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {openId && <ProjectModal projectId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}
