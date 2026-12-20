import { useState } from 'react';
import { Search } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import ProjectModal from '../../components/ProjectModal';
import ProgressBar from '../../components/ProgressBar';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';
import { dateFmt, shortInr } from '../../utils/format';

const STATUSES = ['Pending', 'Proposal Received', 'Approved', 'In Progress', 'Completed', 'Cancelled'];

/** Used by the admin ("Manage Projects") and by government officers ("Monitor Projects"). */
export default function AdminProjects({ monitor }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = useFetch(`/projects?limit=100&q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}`);

  return (
    <>
      <PageHead
        title={monitor ? 'Monitor Projects' : 'Manage Projects'}
        subtitle={monitor ? 'Registered construction projects with status, budget and progress.' : 'View, update or remove any project on the platform.'}
      />
      <div className="filters">
        <div className="search-box"><Search size={18} /><input className="input" placeholder="Search title, location or description" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.projects.length === 0 && <div className="card"><Empty title="No projects found" /></div>}
      {data?.projects.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Project</th><th>Client</th><th>Contractor</th><th>Budget</th><th>Progress</th><th>Status</th><th>Deadline</th></tr></thead>
            <tbody>
              {data.projects.map((p) => (
                <tr key={p.id} className="clickable" onClick={() => setOpenId(p.id)}>
                  <td><div className="cell-title">{p.title}</div><div className="cell-sub">{p.project_type} · {p.location}</div></td>
                  <td>{p.client_name}</td>
                  <td>{p.contractor_company || p.contractor_name || '—'}</td>
                  <td>{shortInr(p.agreed_budget || p.budget)}</td>
                  <td style={{ minWidth: 140 }}><ProgressBar value={p.progress} size="sm" /></td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{dateFmt(p.expected_end_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <p className="muted small" style={{ marginTop: 10 }}>{data.total} project(s)</p>}
      {openId && <ProjectModal projectId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}
