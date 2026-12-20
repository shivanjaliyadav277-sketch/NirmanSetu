import { useState } from 'react';
import { Send } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Loader, PageHead, Tabs } from '../../components/UI';
import { dateFmt, inr } from '../../utils/format';

/**
 * mode "applications": every application, with withdraw for pending ones.
 * mode "assigned": accepted work, where the worker starts it and marks it completed.
 */
export default function MyApplications({ mode = 'applications' }) {
  const toast = useToast();
  const assigned = mode === 'assigned';
  const [status, setStatus] = useState('');
  const query = assigned ? 'accepted,in_progress,completed' : status;
  const { data, loading, error, reload } = useFetch(`/work-applications/mine?status=${query}`);

  const call = async (fn, msg) => {
    try {
      await fn();
      toast.success(msg);
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHead title={assigned ? 'Assigned Work' : 'My Applications'}
        subtitle={assigned ? 'Work you have been hired for. Update its status as you go.' : 'Track the work you applied for.'} />
      {!assigned && (
        <Tabs value={status} onChange={setStatus} tabs={[
          { value: '', label: 'All' }, { value: 'pending', label: 'Pending' }, { value: 'accepted', label: 'Accepted' },
          { value: 'rejected', label: 'Rejected' }, { value: 'withdrawn', label: 'Withdrawn' },
        ]} />
      )}
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.applications.length === 0 && (
        <div className="card"><Empty icon={Send} title={assigned ? 'No assigned work yet' : 'No applications here'} text="Browse available work and apply to get started." /></div>
      )}
      {data?.applications.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Work</th><th>Project</th><th>Contractor</th><th>Wage</th><th>Applied</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.applications.map((a) => (
                <tr key={a.id}>
                  <td><div className="cell-title">{a.title}</div><div className="cell-sub">{a.skill_required}</div></td>
                  <td>{a.project_title}<div className="cell-sub">{a.project_location}</div></td>
                  <td>{a.company_name || a.contractor_name}</td>
                  <td>{inr(a.daily_wage)} / day</td>
                  <td>{dateFmt(a.created_at)}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td><div className="actions">
                    {a.status === 'pending' && (
                      <button className="btn btn-outline btn-sm" onClick={() => window.confirm('Withdraw this application?') && call(() => api.patch(`/work-applications/${a.id}/withdraw`), 'Application withdrawn')}>Withdraw</button>
                    )}
                    {a.status === 'accepted' && <button className="btn btn-navy btn-sm" onClick={() => call(() => api.patch(`/work-applications/${a.id}/work-status`, { status: 'in_progress' }), 'Work started')}>Start work</button>}
                    {a.status === 'in_progress' && <button className="btn btn-success btn-sm" onClick={() => call(() => api.patch(`/work-applications/${a.id}/work-status`, { status: 'completed' }), 'Work marked as completed')}>Mark completed</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
