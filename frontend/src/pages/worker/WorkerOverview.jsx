import { Link } from 'react-router-dom';
import { Briefcase, CheckCircle2, Search, Send } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { ErrorBox, Loader, PageHead, Stat } from '../../components/UI';
import BarChart from '../../components/BarChart';

export default function WorkerOverview() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/dashboard');
  if (loading && !data) return <Loader />;
  const s = data?.stats;
  return (
    <>
      <PageHead title={`Welcome, ${user.name.split(' ')[0]}`} subtitle="Find construction work and track your applications.">
        <Link to="/worker/browse" className="btn btn-primary"><Search size={18} /> Browse Work</Link>
      </PageHead>
      <ErrorBox text={error} />
      {s && (
        <>
          <div className="grid grid-3">
            <Stat icon={Briefcase} label="Open work" value={s.open_work} tone="blue" />
            <Stat icon={Send} label="My applications" value={s.applications} tone="navy" />
            <Stat icon={CheckCircle2} label="Accepted" value={s.accepted} tone="green" />
          </div>
          <div className="card" style={{ marginTop: 20 }}>
            <div className="card-title"><h3>My applications</h3><Link to="/worker/applications" className="small" style={{ color: 'var(--orange-d)', fontWeight: 600 }}>View all</Link></div>
            <BarChart data={data.application_counts} colors={{ pending: '#d97706', accepted: '#2563eb', in_progress: '#ea580c', completed: '#16a34a', rejected: '#dc2626', withdrawn: '#94a3b8' }} empty="You have not applied for any work yet." />
          </div>
        </>
      )}
    </>
  );
}
