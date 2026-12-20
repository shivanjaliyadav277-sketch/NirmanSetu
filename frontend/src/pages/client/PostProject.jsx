import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import { ErrorBox, Field, PageHead } from '../../components/UI';

const FALLBACK_TYPES = ['Residential', 'Commercial', 'Industrial', 'Infrastructure', 'Renovation', 'Interior'];
const today = () => new Date().toISOString().slice(0, 10);

export default function PostProject() {
  const toast = useToast();
  const navigate = useNavigate();
  const cats = useFetch('/public/categories?type=project');
  const types = cats.data?.categories.length ? cats.data.categories.map((c) => c.name) : FALLBACK_TYPES;

  const [f, setF] = useState({ title: '', project_type: '', location: '', budget: '', description: '', start_date: '', expected_end_date: '' });
  const [files, setFiles] = useState([]);
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const addFiles = (e) => {
    const picked = Array.from(e.target.files);
    const all = [...files, ...picked].slice(0, 5);
    if (files.length + picked.length > 5) toast.error('You can upload at most 5 images');
    setFiles(all);
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.expected_end_date < f.start_date) {
      setErrs({ expected_end_date: 'Must be on or after the start date' });
      return;
    }
    setBusy(true);
    setErrs({});
    try {
      const body = new FormData();
      Object.entries({ ...f, project_type: f.project_type || types[0] }).forEach(([k, v]) => body.append(k, v));
      files.forEach((file) => body.append('images', file));
      await api.post('/projects', body);
      toast.success('Project posted! It is now visible to contractors.');
      navigate('/client/projects');
    } catch (err) {
      setErrs(fieldErrors(err));
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Post New Project" subtitle="Describe your project. Verified contractors will send you proposals." />
      <form className="card" onSubmit={submit} style={{ maxWidth: 860 }}>
        <ErrorBox text={error} />
        <div className="form-grid">
          <div className="full"><Field label="Project name" required error={errs.title}><input className="input" value={f.title} onChange={set('title')} required minLength={3} placeholder="e.g. 3 BHK Villa Construction" /></Field></div>
          <Field label="Project type" required error={errs.project_type}>
            <select className="input" value={f.project_type || types[0]} onChange={set('project_type')}>{types.map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
          <Field label="Location" required error={errs.location}><input className="input" value={f.location} onChange={set('location')} required placeholder="City / area" /></Field>
          <Field label="Budget (₹)" required error={errs.budget}><input className="input" type="number" min="1" value={f.budget} onChange={set('budget')} required /></Field>
          <span />
          <Field label="Start date" required error={errs.start_date}><input className="input" type="date" min={today()} value={f.start_date} onChange={set('start_date')} required /></Field>
          <Field label="Expected completion date" required error={errs.expected_end_date}><input className="input" type="date" min={f.start_date || today()} value={f.expected_end_date} onChange={set('expected_end_date')} required /></Field>
          <div className="full"><Field label="Project description" required error={errs.description}><textarea className="input" rows={5} value={f.description} onChange={set('description')} required minLength={10} placeholder="Scope of work, floors, materials, special requirements..." /></Field></div>
          <div className="full">
            <span className="label">Project images (optional, up to 5)</span>
            <label className="upload-box" style={{ display: 'block', marginTop: 6 }}>
              <ImagePlus size={26} /><div>Click to add JPG, PNG or WEBP images (max 5 MB each)</div>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={addFiles} />
            </label>
            {files.length > 0 && (
              <div className="thumbs">
                {files.map((file, i) => (
                  <div key={file.name + i}><img src={URL.createObjectURL(file)} alt={file.name} />
                    <button type="button" aria-label="Remove" onClick={() => setFiles(files.filter((_, j) => j !== i))}>×</button></div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/client/projects')}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Posting...' : 'Post project'}</button>
        </div>
      </form>
    </>
  );
}
