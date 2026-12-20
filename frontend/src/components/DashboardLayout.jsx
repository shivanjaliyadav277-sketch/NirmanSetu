import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, BarChart3, Bell, Briefcase, Building2, ClipboardCheck, FileText, FolderKanban, HardHat, LayoutDashboard,
  FileText as FileTextIcon, Images, LogOut, Mail, Menu, MessageSquare, Package, PlusCircle, Ruler, Search, ShoppingCart, Tags, User, UserCheck, Users, Wrench, X, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { Logo } from './Navbar';
import { ROLE_LABEL } from '../utils/format';

const common = [
  { to: 'messages', label: 'Messages', icon: MessageSquare },
  { to: 'notifications', label: 'Notifications', icon: Bell },
  { to: 'profile', label: 'Profile', icon: User },
];

const NAV = {
  client: [
    { to: '', label: 'Dashboard', icon: LayoutDashboard },
    { to: 'post', label: 'Post New Project', icon: PlusCircle },
    { to: 'projects', label: 'My Projects', icon: FolderKanban },
    { to: 'contractors', label: 'Find Contractors', icon: HardHat },
    { to: 'architects', label: 'Find Architects', icon: Ruler },
    { to: 'materials', label: 'Order Materials', icon: Package },
    ...common,
  ],
  contractor: [
    { to: '', label: 'Dashboard', icon: LayoutDashboard },
    { to: 'browse', label: 'Browse Projects', icon: Search },
    { to: 'proposals', label: 'My Proposals', icon: FileText },
    { to: 'projects', label: 'My Projects', icon: FolderKanban },
    { to: 'workforce', label: 'Workforce', icon: Users },
    { to: 'materials', label: 'Order Materials', icon: Package },
    ...common,
  ],
  architect: [
    { to: '', label: 'Dashboard', icon: LayoutDashboard },
    { to: 'projects', label: 'Browse Projects', icon: Search },
    { to: 'assigned', label: 'My Assigned Projects', icon: FolderKanban },
    { to: 'proposals', label: 'Design Proposals', icon: FileTextIcon },
    { to: 'portfolio', label: 'Design Portfolio', icon: Images },
    { to: 'documents', label: 'Design Documents', icon: FileText },
    { to: 'clients', label: 'My Clients', icon: UserCheck },
    ...common,
  ],
  worker: [
    { to: '', label: 'Dashboard', icon: LayoutDashboard },
    { to: 'browse', label: 'Available Work', icon: Search },
    { to: 'applications', label: 'My Applications', icon: FileText },
    { to: 'assigned', label: 'Assigned Work', icon: Wrench },
    { to: 'skills', label: 'Skills & Experience', icon: HardHat },
    { to: 'projects', label: 'Ongoing Projects', icon: FolderKanban },
    ...common,
  ],
  supplier: [
    { to: '', label: 'Dashboard', icon: LayoutDashboard },
    { to: 'products', label: 'My Materials', icon: Package },
    { to: 'prices', label: 'Prices & Stock', icon: Tags },
    { to: 'orders', label: 'Orders & Requests', icon: ShoppingCart },
    { to: 'projects', label: 'Ongoing Projects', icon: FolderKanban },
    ...common,
  ],
  government: [
    { to: '', label: 'Dashboard', icon: LayoutDashboard },
    { to: 'projects', label: 'Monitor Projects', icon: Building2 },
    { to: 'inspections', label: 'Inspection Records', icon: ClipboardCheck },
    { to: 'reports', label: 'Monitoring Reports', icon: BarChart3 },
    ...common,
  ],
  admin: [
    { to: '', label: 'Dashboard', icon: LayoutDashboard },
    { to: 'users', label: 'Manage Users', icon: Users },
    { to: 'projects', label: 'Manage Projects', icon: FolderKanban },
    { to: 'complaints', label: 'Complaints', icon: AlertTriangle },
    { to: 'categories', label: 'Categories', icon: Tags },
    { to: 'inbox', label: 'Contact Inbox', icon: Mail },
    ...common.filter((c) => c.to !== 'messages'),
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const base = `/${user.role}`;

  // Poll the unread-notification count
  useEffect(() => {
    let alive = true;
    const load = () => api.get('/notifications?unread=1').then((r) => alive && setUnread(r.data.unread)).catch(() => {});
    load();
    const t = setInterval(load, 20000);
    return () => { alive = false; clearInterval(t); };
  }, [location.pathname]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <div className="dash">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-top">
          <Logo light />
          <button className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <div className="role-chip"><ShieldCheck size={14} /> {ROLE_LABEL[user.role]}</div>
        <nav>
          {(NAV[user.role] || []).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to ? `${base}/${to}` : base} end={to === ''} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} /> <span>{label}</span>
              {to === 'notifications' && unread > 0 && <em className="count">{unread}</em>}
            </NavLink>
          ))}
        </nav>
        <button className="side-link logout" onClick={() => { logout(); navigate('/'); }}>
          <LogOut size={18} /> <span>Logout</span>
        </button>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="dash-main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <Link to="/" className="topbar-home">← Website</Link>
          <div className="topbar-right">
            <Link to={`${base}/notifications`} className="bell" aria-label="Notifications">
              <Bell size={20} />
              {unread > 0 && <span className="bell-dot">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <Link to={`${base}/profile`} className="user-pill">
              <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
              <span className="user-pill-text"><b>{user.name}</b><small>{ROLE_LABEL[user.role]}</small></span>
            </Link>
          </div>
        </header>
        {['contractor', 'architect', 'worker', 'supplier', 'government'].includes(user.role) && !user.is_verified && (
          <div className="alert alert-warn banner">Your account is awaiting verification by the administrator. Some features stay limited until then.</div>
        )}
        <div className="dash-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
