import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, Hammer, Search, Send } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { Empty, ErrorBox, Loader, PageHead, Stat } from '../../components/UI';
import BarChart from '../../components/BarChart';
import ProgressBar from '../../components/ProgressBar';
import StatusBadge from '../../components/StatusBadge';

export default function ContractorOverview() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/dashboard');
  if (loading && !data) return <Loader />;
  const s = data?.stats;

  return (
    <>
      <PageHead title={`Welcome, ${user.name.split(' ')[0]}`} subtitle="Find new projects and manage the ones assigned to you.">
        <Link to="/contractor/browse" className="btn btn-primary"><Search size={18} /> Browse Projects</Link>
      </PageHead>
      <ErrorBox text={error} />
      {s && (
        <>
          <div className="grid grid-4">
            <Stat icon={Search} label="Open projects" value={s.open_projects} tone="blue" />
            <Stat icon={Send} label="Proposals sent" value={s.proposals_sent} tone="navy" />
            <Stat icon={Hammer} label="Active projects" value={s.active_projects} tone="orange" />
            <Stat icon={CheckCircle2} label="Completed" value={s.completed_projects} tone="green" />
          </div>
          <div className="grid grid-2" style={{ marginTop: 20 }}>
            <div className="card">
              <div className="card-title"><h3>My proposals</h3><FileText size={18} color="#64748b" /></div>
              <BarChart data={data.proposal_counts} colors={{ pending: '#d97706', accepted: '#16a34a', rejected: '#dc2626', withdrawn: '#94a3b8' }} empty="You have not sent any proposals yet." />
            </div>
            <div className="card">
              <div className="card-title"><h3>Active projects</h3><Link to="/contractor/projects" className="small" style={{ color: 'var(--orange-d)', fontWeight: 600 }}>Manage</Link></div>
              {data.active_projects.length === 0 && <Empty title="No active projects" text="Projects appear here once a client accepts your proposal." />}
              <div className="stack">
                {data.active_projects.map((p) => (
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
