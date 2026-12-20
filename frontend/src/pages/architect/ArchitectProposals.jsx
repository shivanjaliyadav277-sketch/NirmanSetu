import { useState } from 'react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import ProjectModal from '../../components/ProjectModal';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Loader, PageHead, Tabs } from '../../components/UI';
import { dateFmt, inr } from '../../utils/format';

export default function ArchitectProposals() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = useFetch(`/design-proposals/mine?status=${status}`);

  const withdraw = async (p) => {
    if (!window.confirm('Withdraw this design proposal?')) return;
    try {
      await api.patch(`/design-proposals/${p.id}/withdraw`);
      toast.success('Design proposal withdrawn');
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHead title="My Design Proposals" subtitle="Track the design proposals you sent to clients." />
      <Tabs value={status} onChange={setStatus} tabs={[
        { value: '', label: 'All' }, { value: 'pending', label: 'Pending' }, { value: 'accepted', label: 'Accepted' },
        { value: 'rejected', label: 'Rejected' }, { value: 'withdrawn', label: 'Withdrawn' },
      ]} />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.proposals.length === 0 && <div className="card"><Empty title="No design proposals here" text="Open a project from Browse Projects and send your design proposal." /></div>}
      {data?.proposals.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Proposal</th><th>Project</th><th>Fee</th><th>Duration</th><th>Sent</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.proposals.map((p) => (
                <tr key={p.id}>
                  <td><div className="cell-title">{p.title}</div></td>
                  <td>{p.project_title}<div className="cell-sub">{p.project_location}</div></td>
                  <td>{inr(p.proposed_fee)}</td>
                  <td>{p.duration_days} days</td>
                  <td>{dateFmt(p.created_at)}</td>
                  <td><StatusBadge status={p.status} /></td>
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
