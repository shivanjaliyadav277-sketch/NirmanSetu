import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import ProjectCard from '../../components/ProjectCard';
import ProjectModal from '../../components/ProjectModal';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';

const STATUSES = ['Pending', 'Proposal Received', 'Approved', 'In Progress', 'Completed', 'Cancelled'];

export default function MyProjects() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = useFetch(`/projects?limit=100&q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}`);

  return (
    <>
      <PageHead title="My Projects" subtitle="Track proposals and progress for every project you posted.">
        <Link to="/client/post" className="btn btn-primary"><PlusCircle size={18} /> Post New Project</Link>
      </PageHead>
      <div className="filters">
        <div className="search-box"><Search size={18} /><input className="input" placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.projects.length === 0 && (
        <div className="card"><Empty title="No projects found" text={q || status ? 'Try different filters.' : 'Post your first project to receive proposals.'}>
          {!q && !status && <Link to="/client/post" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>Post a project</Link>}
        </Empty></div>
      )}
      <div className="grid grid-3">
        {data?.projects.map((p) => (
          <ProjectCard key={p.id} project={p} onClick={() => setOpenId(p.id)}
            footer={p.proposal_count > 0 && ['Pending', 'Proposal Received'].includes(p.status) ? <span className="badge badge-blue" style={{ alignSelf: 'flex-start' }}>{p.proposal_count} proposal(s) to review</span> : null} />
        ))}
      </div>
      {openId && <ProjectModal projectId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}
