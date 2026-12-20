import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, FolderKanban, Hammer, IndianRupee, PlusCircle } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { ErrorBox, Loader, PageHead, Stat, Empty } from '../../components/UI';
import BarChart, { STATUS_COLORS } from '../../components/BarChart';
import ProgressBar from '../../components/ProgressBar';
import StatusBadge from '../../components/StatusBadge';
import { shortInr } from '../../utils/format';

export default function ClientOverview() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/dashboard');
  if (loading && !data) return <Loader />;
  const s = data?.stats;

  return (
    <>
      <PageHead title={`Welcome, ${user.name.split(' ')[0]}`} subtitle="Here is an overview of your construction projects.">
        <Link to="/client/post" className="btn btn-primary"><PlusCircle size={18} /> Post New Project</Link>
      </PageHead>
      <ErrorBox text={error} />
      {s && (
        <>
          <div className="grid grid-4">
            <Stat icon={FolderKanban} label="Total projects" value={s.total_projects} tone="navy" />
            <Stat icon={Hammer} label="Active projects" value={s.active_projects} tone="orange" />
            <Stat icon={CheckCircle2} label="Completed" value={s.completed_projects} tone="green" />
            <Stat icon={FileText} label="Proposals awaiting you" value={s.pending_proposals} tone="blue" />
          </div>
          <div className="grid grid-2" style={{ marginTop: 20 }}>
            <div className="card">
              <div className="card-title"><h3>Projects by status</h3><span className="muted small"><IndianRupee size={13} style={{ verticalAlign: '-2px' }} />Total budget {shortInr(s.total_budget)}</span></div>
              <BarChart data={data.status_counts} colors={STATUS_COLORS} empty="Post your first project to see statistics." />
            </div>
            <div className="card">
              <div className="card-title"><h3>Recent projects</h3><Link to="/client/projects" className="small" style={{ color: 'var(--orange-d)', fontWeight: 600 }}>View all</Link></div>
              {data.recent_projects.length === 0 && <Empty title="No projects yet" text="Post a project to start receiving proposals." />}
              <div className="stack">
                {data.recent_projects.map((p) => (
                  <div key={p.id}>
                    <div className="row-between"><b>{p.title}</b><StatusBadge status={p.status} /></div>
                    <ProgressBar value={p.progress} size="sm" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
