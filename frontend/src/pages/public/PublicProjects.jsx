import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import ProjectCard from '../../components/ProjectCard';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import ProgressBar from '../../components/ProgressBar';
import { Empty, ErrorBox, Loader } from '../../components/UI';
import { dateFmt, inr } from '../../utils/format';

const STATUSES = ['Pending', 'Proposal Received', 'Approved', 'In Progress', 'Completed'];

export default function PublicProjects() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [sel, setSel] = useState(null);
  const cats = useFetch('/public/categories?type=project');
  const { data, loading, error } = useFetch(
    `/public/projects?q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}&status=${encodeURIComponent(status)}`
  );

  return (
    <>
      <div className="page-banner"><div className="container"><h1>Projects</h1><p>Browse construction projects posted on NirmanSetu.</p></div></div>
      <div className="container section">
        <div className="filters">
          <div className="search-box"><Search size={18} /><input className="input" placeholder="Search by title or location" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            {cats.data?.categories.map((c) => <option key={c.id}>{c.name}</option>)}
          </select>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <ErrorBox text={error} />
        {loading && !data && <Loader />}
        {data?.projects.length === 0 && <Empty title="No projects found" text="Try changing the filters." />}
        <div className="grid grid-3">{data?.projects.map((p) => <ProjectCard key={p.id} project={p} onClick={() => setSel(p)} />)}</div>
      </div>

      {sel && (
        <Modal title={sel.title} onClose={() => setSel(null)} size="md">
          <div className="row"><StatusBadge status={sel.status} /><span className="muted small">{sel.project_type} · {sel.location}</span></div>
          <div className="detail-grid" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>
            <div className="detail-item"><small>Budget</small><b>{inr(sel.budget)}</b></div>
            <div className="detail-item"><small>Expected completion</small><b>{dateFmt(sel.expected_end_date)}</b></div>
          </div>
          <ProgressBar value={sel.progress} />
          <div className="alert alert-info" style={{ marginTop: 18 }}>
            {user ? (
              <>Open your <Link to={`/${user.role}`}><b>dashboard</b></Link> to view full details{user.role === 'contractor' ? ' and submit a proposal.' : '.'}</>
            ) : (
              <><Link to="/login"><b>Login</b></Link> or <Link to="/register"><b>register</b></Link> to view full details and send proposals.</>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
