import { Link } from 'react-router-dom';
import { AlertTriangle, Building2, CheckCircle2, ClipboardCheck, Gauge, Hammer, IndianRupee, ShieldAlert } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { ErrorBox, Loader, PageHead, Stat } from '../../components/UI';
import BarChart, { STATUS_COLORS } from '../../components/BarChart';
import ProgressBar from '../../components/ProgressBar';
import StatusBadge from '../../components/StatusBadge';
import { shortInr } from '../../utils/format';

export default function GovOverview() {
  const { data, loading, error } = useFetch('/dashboard');
  if (loading && !data) return <Loader />;
  const s = data?.stats;
  return (
    <>
      <PageHead title="Government Dashboard" subtitle="Monitor registered construction projects across the platform.">
        <Link to="/government/reports" className="btn btn-primary">Generate report</Link>
      </PageHead>
      <ErrorBox text={error} />
      {s && (
        <>
          <div className="grid grid-4">
            <Stat icon={Building2} label="Registered projects" value={s.registered_projects} tone="navy" />
            <Stat icon={Hammer} label="In progress" value={s.in_progress} tone="orange" />
            <Stat icon={CheckCircle2} label="Completed" value={s.completed} tone="green" />
            <Stat icon={AlertTriangle} label="Past deadline" value={s.delayed} tone="red" />
            <Stat icon={IndianRupee} label="Total budget" value={shortInr(s.total_budget)} tone="blue" />
            <Stat icon={Gauge} label="Average progress" value={`${s.average_progress}%`} tone="purple" />
            <Stat icon={ClipboardCheck} label="Inspections" value={s.inspections} tone="navy" />
            <Stat icon={ShieldAlert} label="Need attention / failed" value={s.flagged_inspections} tone="red" />
          </div>
          <div className="grid grid-2" style={{ marginTop: 20 }}>
            <div className="card"><h3>Projects by status</h3><BarChart data={data.status_counts} colors={STATUS_COLORS} empty="No registered projects yet." /></div>
            <div className="card">
              <div className="card-title"><h3>Recently updated</h3><Link to="/government/projects" className="small" style={{ color: 'var(--orange-d)', fontWeight: 600 }}>View all</Link></div>
              <div className="stack">
                {data.recent_projects.map((p) => (
                  <div key={p.id}>
                    <div className="row-between"><div><b>{p.title}</b><div className="cell-sub">{p.location} · {shortInr(p.budget)}</div></div><StatusBadge status={p.status} /></div>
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
