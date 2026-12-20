import { Building2, Calendar, MapPin } from 'lucide-react';
import StatusBadge from './StatusBadge';
import ProgressBar from './ProgressBar';
import { dateFmt, shortInr } from '../utils/format';

/** Works for both the public list (project.image) and the dashboard list (project.images[]). */
export default function ProjectCard({ project, onClick, footer }) {
  const img = project.image || project.images?.[0];
  const showProgress = !['Pending', 'Proposal Received', 'Cancelled'].includes(project.status);
  return (
    <div className="card project-card" onClick={onClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onClick?.()}>
      <div className="project-thumb">
        {img ? <img src={img} alt={project.title} loading="lazy" /> : <Building2 size={44} />}
        <StatusBadge status={project.status} />
      </div>
      <div className="project-body">
        <h4>{project.title}</h4>
        <div className="project-meta">
          <span><MapPin size={14} /> {project.location}</span>
          <span><Calendar size={14} /> {dateFmt(project.expected_end_date)}</span>
        </div>
        <div className="row-between">
          <span className="muted small">{project.project_type}</span>
          <span className="project-budget">{shortInr(project.budget)}</span>
        </div>
        {showProgress && <ProgressBar value={project.progress} size="sm" />}
        {footer}
      </div>
    </div>
  );
}
