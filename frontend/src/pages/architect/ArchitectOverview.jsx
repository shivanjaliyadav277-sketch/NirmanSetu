import { Link } from 'react-router-dom';
import { FileText, FolderKanban, Images, Search } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { ErrorBox, Loader, PageHead, Stat } from '../../components/UI';

export default function ArchitectOverview() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/dashboard');
  if (loading && !data) return <Loader />;
  const s = data?.stats;
  return (
    <>
      <PageHead title={`Welcome, ${user.name.split(' ')[0]}`} subtitle="Find projects, send design proposals and share your designs.">
        <Link to="/architect/projects" className="btn btn-primary"><Search size={18} /> Browse Projects</Link>
      </PageHead>
      <ErrorBox text={error} />
      {s && (
        <div className="grid grid-3">
          <Stat icon={FolderKanban} label="Assigned projects" value={s.assigned_projects} tone="orange" />
          <Stat icon={FileText} label="Design proposals" value={s.design_proposals} tone="navy" />
          <Stat icon={Images} label="Files uploaded" value={s.documents} tone="blue" />
        </div>
      )}
      <div className="grid grid-3" style={{ marginTop: 20 }}>
        <Link to="/architect/portfolio" className="card"><h4>Design portfolio</h4><p className="muted small" style={{ margin: 0 }}>Show your best work to clients.</p></Link>
        <Link to="/architect/documents" className="card"><h4>Design documents</h4><p className="muted small" style={{ margin: 0 }}>Upload drawings and plans for your projects.</p></Link>
        <Link to="/architect/clients" className="card"><h4>My clients</h4><p className="muted small" style={{ margin: 0 }}>Clients whose projects you are designing.</p></Link>
      </div>
    </>
  );
}
