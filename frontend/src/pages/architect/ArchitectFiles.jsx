import { useState } from 'react';
import { FileText, Images, Trash2, Upload } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import { Empty, ErrorBox, Field, Loader, PageHead } from '../../components/UI';
import { dateFmt } from '../../utils/format';

const isImage = (url) => /\.(jpe?g|png|webp)$/i.test(url);

/** kind "portfolio": public showcase of designs. kind "document": drawings shared with the client of a project. */
export default function ArchitectFiles({ kind }) {
  const toast = useToast();
  const portfolio = kind === 'portfolio';
  const { data, loading, error, reload } = useFetch(`/designs?kind=${kind}`);
  const [open, setOpen] = useState(false);

  const remove = async (d) => {
    if (!window.confirm(`Delete "${d.title}"?`)) return;
    try {
      await api.delete(`/designs/${d.id}`);
      toast.success('File deleted');
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHead title={portfolio ? 'Design Portfolio' : 'Design Documents'}
        subtitle={portfolio ? 'Your best designs, shown to clients who look for architects.' : 'Upload drawings and plans for the projects you are assigned to.'}>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Upload size={18} /> {portfolio ? 'Add to portfolio' : 'Upload document'}</button>
      </PageHead>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.designs.length === 0 && (
        <div className="card"><Empty icon={portfolio ? Images : FileText} title={portfolio ? 'Your portfolio is empty' : 'No documents yet'}
          text={portfolio ? 'Add images or PDFs of your past designs.' : 'Documents are shared with the client of the project you pick.'} /></div>
      )}
      <div className="grid grid-3">
        {data?.designs.map((d) => (
          <div className="card" key={d.id}>
            {isImage(d.url) && <a href={d.url} target="_blank" rel="noreferrer"><img src={d.url} alt={d.title} style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 8, marginBottom: 10 }} /></a>}
            <div className="row-between"><h4 style={{ margin: 0 }}>{d.title}</h4><button className="icon-btn" aria-label={`Delete ${d.title}`} onClick={() => remove(d)}><Trash2 size={17} color="#dc2626" /></button></div>
            {d.description && <p className="muted small" style={{ margin: '6px 0' }}>{d.description}</p>}
            <p className="muted small" style={{ margin: '6px 0' }}>{d.project_title ? `Project: ${d.project_title} · ` : ''}{dateFmt(d.created_at)}</p>
            <a className="btn btn-outline btn-sm" href={d.url} target="_blank" rel="noreferrer">Open file</a>
          </div>
        ))}
      </div>
      {open && <UploadForm kind={kind} onClose={() => setOpen(false)} onDone={() => { setOpen(false); reload(); }} />}
    </>
  );
}

function UploadForm({ kind, onClose, onDone }) {
  const toast = useToast();
  const projects = useFetch(kind === 'document' ? '/projects?scope=assigned&limit=100' : null);
  const [f, setF] = useState({ title: '', description: '', project_id: '' });
  const [file, setFile] = useState(null);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please choose a file');
    const body = new FormData();
    body.append('kind', kind);
    body.append('title', f.title);
    if (f.description) body.append('description', f.description);
    if (kind === 'document') body.append('project_id', f.project_id);
    body.append('file', file);
    setBusy(true);
    setErrs({});
    try {
      await api.post('/designs', body);
      toast.success(kind === 'portfolio' ? 'Added to your portfolio' : 'Document uploaded and shared with the client');
      onDone();
    } catch (err) {
      setErrs(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const none = kind === 'document' && projects.data && projects.data.projects.length === 0;
  return (
    <Modal title={kind === 'portfolio' ? 'Add to portfolio' : 'Upload design document'} onClose={onClose}>
      <form onSubmit={submit}>
        {none && <div className="alert alert-warn">You have no assigned projects yet. A client must accept your design proposal first.</div>}
        <div className="form-grid">
          <div className="full"><Field label="Title" required error={errs.title}><input className="input" value={f.title} onChange={set('title')} required minLength={2} /></Field></div>
          {kind === 'document' && (
            <div className="full">
              <Field label="Project" required error={errs.project_id}>
                <select className="input" value={f.project_id} onChange={set('project_id')} required>
                  <option value="">Select a project</option>
                  {projects.data?.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </Field>
            </div>
          )}
          <div className="full"><Field label="Description" error={errs.description}><input className="input" value={f.description} onChange={set('description')} maxLength={500} /></Field></div>
          <div className="full"><Field label="File" required hint="Image, PDF, Word, ZIP or CAD file up to 15 MB"><input className="input" type="file" onChange={(e) => setFile(e.target.files[0] || null)} required /></Field></div>
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy || none}>{busy ? 'Uploading...' : 'Upload'}</button></div>
      </form>
    </Modal>
  );
}
