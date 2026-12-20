import { Link } from 'react-router-dom';
import { Clock, MessageSquare, Search, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PageHead } from '../../components/UI';
import { ROLE_LABEL } from '../../utils/format';

const FUTURE = {
  architect: ['Design portfolio and uploads', 'Design document sharing with clients', 'Design proposals for projects', 'Client management'],
  worker: ['Browse and apply for available work', 'Application tracking and assigned work status', 'Skills and experience showcase'],
  supplier: ['Product catalogue and price management', 'Material orders from contractors and clients', 'Customer request handling'],
};

/** Dashboard for architects, workers and suppliers: core features now, the rest listed as Future Scope. */
export default function RoleOverview() {
  const { user } = useAuth();
  const base = `/${user.role}`;
  return (
    <>
      <PageHead title={`Welcome, ${user.name.split(' ')[0]}`} subtitle={`${ROLE_LABEL[user.role]} dashboard`} />
      <div className="grid grid-3">
        <Link to={`${base}/projects`} className="card"><div className="service-icon"><Search size={24} /></div><h4>{user.role === 'architect' ? 'Browse projects' : 'Ongoing projects'}</h4><p className="muted small" style={{ margin: 0 }}>See construction projects on the platform and their progress.</p></Link>
        <Link to={`${base}/messages`} className="card"><div className="service-icon"><MessageSquare size={24} /></div><h4>Messages</h4><p className="muted small" style={{ margin: 0 }}>Chat with clients and contractors.</p></Link>
        <Link to={`${base}/profile`} className="card"><div className="service-icon"><User size={24} /></div><h4>Profile</h4><p className="muted small" style={{ margin: 0 }}>Keep your skills and experience up to date so clients can find you.</p></Link>
      </div>
      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-title"><h3>Coming in a future version</h3><span className="badge badge-amber"><Clock size={12} style={{ verticalAlign: '-2px' }} /> Future scope</span></div>
        <ul className="muted" style={{ margin: 0, paddingLeft: 20 }}>{FUTURE[user.role].map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
    </>
  );
}
