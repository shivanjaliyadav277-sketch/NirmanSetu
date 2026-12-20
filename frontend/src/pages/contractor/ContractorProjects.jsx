import { useState } from 'react';
import useFetch from '../../utils/useFetch';
import ProjectCard from '../../components/ProjectCard';
import ProjectModal from '../../components/ProjectModal';
import { Empty, ErrorBox, Loader, PageHead, Tabs } from '../../components/UI';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'Approved', label: 'Accepted' },
  { value: 'In Progress', label: 'Active' },
  { value: 'Completed', label: 'Completed' },
];

export default function ContractorProjects() {
  const [tab, setTab] = useState('all');
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = useFetch('/projects?limit=100');
  const all = data?.projects || [];
  const shown = tab === 'all' ? all : all.filter((p) => p.status === tab);
  const count = (v) => (v === 'all' ? all.length : all.filter((p) => p.status === v).length);

  return (
    <>
      <PageHead title="My Projects" subtitle="Projects assigned to you. Open a project to update its progress." />
      <Tabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: count(t.value) }))} />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data && shown.length === 0 && <div className="card"><Empty title="No projects here" text="When a client accepts your proposal, the project appears here." /></div>}
      <div className="grid grid-3">
        {shown.map((p) => (
          <ProjectCard key={p.id} project={p} onClick={() => setOpenId(p.id)}
            footer={['Approved', 'In Progress'].includes(p.status) ? <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); setOpenId(p.id); }}>Update progress</button> : null} />
        ))}
      </div>
      {openId && <ProjectModal projectId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}
