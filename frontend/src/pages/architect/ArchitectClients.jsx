import { useNavigate } from 'react-router-dom';
import { MessageSquare, Users } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';

export default function ArchitectClients() {
  const navigate = useNavigate();
  const { data, loading, error } = useFetch('/architect/clients');
  return (
    <>
      <PageHead title="My Clients" subtitle="Clients whose projects you have been assigned to." />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.clients.length === 0 && <div className="card"><Empty icon={Users} title="No clients yet" text="A client appears here once they accept your design proposal." /></div>}
      <div className="grid grid-3">
        {data?.clients.map((c) => (
          <div className="card" key={c.id}>
            <h4 style={{ margin: 0 }}>{c.name}</h4>
            <p className="muted small" style={{ margin: '4px 0' }}>{c.organization || 'Individual client'}{c.city ? ` · ${c.city}` : ''}</p>
            <p className="small" style={{ margin: '4px 0' }}>{c.email}{c.phone ? ` · ${c.phone}` : ''}</p>
            <p className="muted small">{c.project_count} project{c.project_count > 1 ? 's' : ''}: {c.projects}</p>
            <button className="btn btn-outline btn-sm" onClick={() => navigate(`/architect/messages?to=${c.id}`)}><MessageSquare size={15} /> Message</button>
          </div>
        ))}
      </div>
    </>
  );
}
