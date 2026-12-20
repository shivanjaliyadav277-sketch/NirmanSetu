import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BadgeCheck, MapPin, MessageSquare, Search, Wallet } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { Empty, ErrorBox, Loader, Tabs } from '../../components/UI';
import { inr } from '../../utils/format';

const TABS = [
  { value: 'contractor', label: 'Contractors' },
  { value: 'architect', label: 'Architects' },
  { value: 'worker', label: 'Workers' },
  { value: 'supplier', label: 'Suppliers' },
];

export function ProCard({ p }) {
  const { user } = useAuth();
  const title = p.company_name || p.firm_name || p.business_name || p.skill || p.role;
  const speciality = p.specialization || p.skill || p.description;
  return (
    <div className="card pro-card">
      <div className="pro-avatar">{p.name.charAt(0).toUpperCase()}</div>
      <h4>{p.name} <BadgeCheck size={16} color="#16a34a" style={{ verticalAlign: 'middle' }} /></h4>
      <div className="muted small">{title}</div>
      <div className="pro-meta">
        {p.city && <span><MapPin size={14} /> {p.city}</span>}
        {p.experience_years > 0 && <span><Award size={14} /> {p.experience_years} yrs</span>}
        {p.daily_wage && <span><Wallet size={14} /> {inr(p.daily_wage)}/day</span>}
      </div>
      <p className="pro-bio">{(p.bio || p.skills_detail || speciality || '').slice(0, 90)}</p>
      {user ? (
        user.id !== p.id && <Link className="btn btn-navy btn-sm" to={`/${user.role}/messages?to=${p.id}`}><MessageSquare size={15} /> Message</Link>
      ) : (
        <Link className="btn btn-outline btn-sm" to="/login">Login to contact</Link>
      )}
    </div>
  );
}

/** Public "Find Professionals" page and the client's Find Contractors / Find Architects pages. */
export default function Professionals({ fixedRole, inDashboard }) {
  const [role, setRole] = useState(fixedRole || 'contractor');
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const { data, loading, error } = useFetch(
    `/public/professionals?role=${role}&q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`
  );

  return (
    <>
      {!inDashboard && (
        <div className="page-banner">
          <div className="container">
            <h1>Find Professionals</h1>
            <p>Browse verified contractors, architects, skilled workers and material suppliers.</p>
          </div>
        </div>
      )}
      <div className={inDashboard ? '' : 'container section'}>
        {inDashboard && (
          <div className="page-head"><div><h2>Find {role === 'architect' ? 'Architects' : 'Contractors'}</h2><p>Verified professionals you can message directly.</p></div></div>
        )}
        {!fixedRole && <Tabs tabs={TABS} value={role} onChange={setRole} />}
        <div className="filters">
          <div className="search-box"><Search size={18} /><input className="input" placeholder="Search by name or city" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <input className="input" style={{ width: 180 }} placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
        </div>
        <ErrorBox text={error} />
        {loading && !data && <Loader />}
        {data && data.professionals.length === 0 && <Empty title="No professionals found" text="Only admin-verified professionals are listed. Try a different search." />}
        <div className="grid grid-4">{data?.professionals.map((p) => <ProCard key={p.id} p={p} />)}</div>
      </div>
    </>
  );
}
