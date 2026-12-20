import { useState } from 'react';
import { Search } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import ProjectCard from '../../components/ProjectCard';
import ProjectModal from '../../components/ProjectModal';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';

/** Read-only project browser for architects, workers and suppliers. */
export default function ProjectsList({ scope = '', title = 'Projects', subtitle = 'Construction projects on the platform.' }) {
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);
  const { data, loading, error } = useFetch(`/projects?limit=100&scope=${scope}&q=${encodeURIComponent(q)}`);
  return (
    <>
      <PageHead title={title} subtitle={subtitle} />
      <div className="filters"><div className="search-box"><Search size={18} /><input className="input" placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.projects.length === 0 && <div className="card"><Empty title="No projects found" /></div>}
      <div className="grid grid-3">{data?.projects.map((p) => <ProjectCard key={p.id} project={p} onClick={() => setOpenId(p.id)} />)}</div>
      {openId && <ProjectModal projectId={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}
