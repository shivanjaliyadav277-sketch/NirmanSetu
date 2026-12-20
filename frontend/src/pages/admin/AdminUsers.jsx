import { useState } from 'react';
import { Search } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';
import { ROLE_LABEL, dateFmt } from '../../utils/format';

export default function AdminUsers() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [verified, setVerified] = useState('');
  const [busyId, setBusyId] = useState(null);
  const { data, loading, error, reload } = useFetch(
    `/admin/users?limit=100&q=${encodeURIComponent(q)}&role=${role}&verified=${verified}`
  );

  const call = async (u, path, body, msg) => {
    setBusyId(u.id);
    try {
      await api.patch(`/admin/users/${u.id}/${path}`, body);
      toast.success(msg);
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHead title="Manage Users" subtitle="Verify professionals and activate or deactivate accounts." />
      <div className="filters">
        <div className="search-box"><Search size={18} /><input className="input" placeholder="Search name, email or city" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          {Object.entries(ROLE_LABEL).filter(([k]) => k !== 'admin').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input" value={verified} onChange={(e) => setVerified(e.target.value)}>
          <option value="">Verified & unverified</option><option value="0">Awaiting verification</option><option value="1">Verified</option>
        </select>
      </div>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.users.length === 0 && <div className="card"><Empty title="No users found" /></div>}
      {data?.users.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>User</th><th>Role</th><th>City</th><th>Verification</th><th>Account</th><th>Joined</th><th>Actions</th></tr></thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td><div className="cell-title">{u.name}</div><div className="cell-sub">{u.email}</div></td>
                  <td>{ROLE_LABEL[u.role]}</td>
                  <td>{u.city || '—'}</td>
                  <td><StatusBadge status={u.is_verified ? 'verified' : 'unverified'} /></td>
                  <td><StatusBadge status={u.is_active ? 'active' : 'inactive'} /></td>
                  <td>{dateFmt(u.created_at)}</td>
                  <td><div className="actions">
                    {u.is_verified
                      ? <button className="btn btn-outline btn-sm" disabled={busyId === u.id} onClick={() => call(u, 'verify', { is_verified: 0 }, 'Verification removed')}>Unverify</button>
                      : <button className="btn btn-success btn-sm" disabled={busyId === u.id} onClick={() => call(u, 'verify', { is_verified: 1 }, `${u.name} verified`)}>Verify</button>}
                    {u.is_active
                      ? <button className="btn btn-outline btn-sm" disabled={busyId === u.id} onClick={() => window.confirm(`Deactivate ${u.name}? They will not be able to log in.`) && call(u, 'active', { is_active: 0 }, 'Account deactivated')}>Deactivate</button>
                      : <button className="btn btn-navy btn-sm" disabled={busyId === u.id} onClick={() => call(u, 'active', { is_active: 1 }, 'Account activated')}>Activate</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <p className="muted small" style={{ marginTop: 10 }}>Showing {data.users.length} of {data.total} users</p>}
    </>
  );
}
