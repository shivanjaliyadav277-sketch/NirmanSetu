import { useState } from 'react';
import { Download, FileBarChart, Printer } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ProgressBar from '../../components/ProgressBar';
import { Empty, PageHead, Stat } from '../../components/UI';
import { cap, dateFmt, inr, shortInr } from '../../utils/format';

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export default function GovReports() {
  const toast = useToast();
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setBusy(true);
    try {
      setReport((await api.get('/government/report')).data);
      toast.success('Report generated');
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = () => {
    const head = ['ID', 'Project', 'Type', 'Location', 'Client', 'Contractor', 'Budget', 'Status', 'Progress %', 'Start', 'Deadline', 'Delayed', 'Inspections', 'Last inspection'];
    const rows = report.projects.map((p) => [p.id, p.title, p.project_type, p.location, p.client_name, p.contractor_company || p.contractor_name || '', p.agreed_budget || p.budget, p.status, p.progress, p.start_date, p.expected_end_date, p.is_delayed ? 'Yes' : 'No', p.inspections_count, p.last_inspection_result || '']);
    const csv = [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `nirmansetu-monitoring-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const s = report?.summary;
  return (
    <>
      <PageHead title="Monitoring Reports" subtitle="Generate a report of all registered projects. Print it or download as CSV.">
        <div className="row no-print">
          <button className="btn btn-primary" onClick={generate} disabled={busy}><FileBarChart size={18} /> {busy ? 'Generating...' : report ? 'Refresh report' : 'Generate report'}</button>
          {report && <button className="btn btn-outline" onClick={() => window.print()}><Printer size={17} /> Print / PDF</button>}
          {report && <button className="btn btn-outline" onClick={downloadCsv}><Download size={17} /> CSV</button>}
        </div>
      </PageHead>

      {!report && <div className="card"><Empty icon={FileBarChart} title="No report yet" text="Click “Generate report” to create a monitoring report from live data." /></div>}
      {report && (
        <>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="report-head">
              <div><h3 style={{ marginBottom: 2 }}>NirmanSetu — Project Monitoring Report</h3>
                <div className="muted small">Generated {new Date(report.generated_at).toLocaleString('en-IN')} by {report.generated_by}</div></div>
            </div>
            <div className="grid grid-4" style={{ marginTop: 16 }}>
              <Stat label="Projects" value={s.total_projects} tone="navy" />
              <Stat label="Total budget" value={shortInr(s.total_budget)} tone="blue" />
              <Stat label="Average progress" value={`${s.average_progress}%`} tone="orange" />
              <Stat label="Past deadline" value={s.delayed_projects} tone="red" />
            </div>
            <p className="muted small" style={{ marginTop: 14, marginBottom: 0 }}>
              By status: {Object.entries(s.by_status).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'no projects'}
            </p>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Project</th><th>Client</th><th>Contractor</th><th>Budget</th><th>Progress</th><th>Status</th><th>Deadline</th><th>Inspections</th></tr></thead>
              <tbody>
                {report.projects.map((p) => (
                  <tr key={p.id}>
                    <td><div className="cell-title">{p.title}</div><div className="cell-sub">{p.location}</div></td>
                    <td>{p.client_name}</td>
                    <td>{p.contractor_company || p.contractor_name || '—'}</td>
                    <td>{inr(p.agreed_budget || p.budget)}</td>
                    <td style={{ minWidth: 130 }}><ProgressBar value={p.progress} size="sm" /></td>
                    <td><StatusBadge status={p.status} />{p.is_delayed && <div><span className="badge badge-red" style={{ marginTop: 4 }}>Delayed</span></div>}</td>
                    <td>{dateFmt(p.expected_end_date)}</td>
                    <td>{p.inspections_count}{p.last_inspection_result && <div className="cell-sub">Last: {cap(p.last_inspection_result)}</div>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
