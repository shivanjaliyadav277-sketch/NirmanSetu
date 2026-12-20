import { useState } from 'react';
import { Search } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import ProjectCard from '../../components/ProjectCard';
import ProjectModal from '../../components/ProjectModal';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';

export default function BrowseProjects() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [openId, setOpenId] = useState(null);
  const cats = useFetch('/public/categories?type=project');
  const { data, loading, error, reload } = useFetch(`/projects?scope=open&limit=100&q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}`);

  return (
    <>
      <PageHead title="Browse Projects" subtitle="Open projects waiting for contractor proposals." />
      <div className="filters">
        <div className="search-box"><Search size={18} /><input className="input" placeholder="Search by title, location or description" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>{cats.data?.categories.map((c) => <option key={c.id}>{c.name}</option>)}
        </select>
      </div>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.projects.length === 0 && <div className="card"><Empty title="No open projects" text="Check back soon — new projects are posted every day." /></div>}
      <div className="grid grid-3">{data?.projects.map((p) => <ProjectCard key={p.id} project={p} onClick={() => setOpenId(p.id)} />)}</div>
      {openId && <ProjectModal projectId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}
