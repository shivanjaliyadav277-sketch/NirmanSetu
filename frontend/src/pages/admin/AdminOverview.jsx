import { Link } from 'react-router-dom';
import { AlertTriangle, FolderKanban, HardHat, ShieldAlert, ShoppingBag, Users, Wrench } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { ErrorBox, Loader, PageHead, Stat } from '../../components/UI';
import BarChart, { STATUS_COLORS } from '../../components/BarChart';
import StatusBadge from '../../components/StatusBadge';
import { ROLE_LABEL, dateFmt } from '../../utils/format';

export default function AdminOverview() {
  const { data, loading, error } = useFetch('/dashboard');
  if (loading && !data) return <Loader />;
  const s = data?.stats;
  const roles = data ? Object.fromEntries(Object.entries(data.role_counts).map(([k, v]) => [ROLE_LABEL[k] || k, v])) : {};

  return (
    <>
      <PageHead title="Admin Dashboard" subtitle="Platform statistics and items that need your attention." />
      <ErrorBox text={error} />
      {s && (
        <>
          <div className="grid grid-4">
            <Stat icon={Users} label="Total users" value={s.total_users} tone="navy" />
            <Stat icon={FolderKanban} label="Total projects" value={s.total_projects} tone="blue" />
            <Stat icon={HardHat} label="Contractors" value={s.total_contractors} tone="orange" />
            <Stat icon={Wrench} label="Workers" value={s.total_workers} tone="green" />
            <Stat icon={ShoppingBag} label="Suppliers" value={s.total_suppliers} tone="purple" />
            <Stat icon={Users} label="Architects" value={s.total_architects} tone="navy" />
            <Link to="/admin/users"><Stat icon={ShieldAlert} label="Pending verifications" value={s.pending_verifications} tone="red" /></Link>
            <Link to="/admin/complaints"><Stat icon={AlertTriangle} label="Open complaints" value={s.open_complaints} tone="orange" /></Link>
          </div>
          <div className="grid grid-2" style={{ marginTop: 20 }}>
            <div className="card"><h3>Users by role</h3><BarChart data={roles} /></div>
            <div className="card"><h3>Projects by status</h3><BarChart data={data.status_counts} colors={STATUS_COLORS} empty="No projects yet." /></div>
          </div>
          <div className="card" style={{ marginTop: 20 }}>
            <div className="card-title"><h3>Recent registrations</h3><Link to="/admin/users" className="small" style={{ color: 'var(--orange-d)', fontWeight: 600 }}>Manage users</Link></div>
            <div className="table-wrap" style={{ boxShadow: 'none' }}>
              <table><thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Joined</th></tr></thead>
                <tbody>{data.recent_users.map((u) => (
                  <tr key={u.id}><td className="cell-title">{u.name}</td><td>{ROLE_LABEL[u.role]}</td>
                    <td><StatusBadge status={u.is_verified ? 'verified' : 'unverified'} /></td><td>{dateFmt(u.created_at)}</td></tr>
                ))}</tbody></table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
