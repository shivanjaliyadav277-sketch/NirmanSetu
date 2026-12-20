import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import { ErrorBox, Field, Loader, PageHead } from '../../components/UI';

export default function AdminCategories() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/public/categories');
  const [name, setName] = useState('');
  const [type, setType] = useState('project');
  const [busy, setBusy] = useState(false);

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/admin/categories', { name, type });
      toast.success('Category added');
      setName('');
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await api.delete(`/admin/categories/${c.id}`);
      toast.success('Category deleted');
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const list = (t) => data?.categories.filter((c) => c.type === t) || [];
  return (
    <>
      <PageHead title="Manage Categories" subtitle="Project types and material categories used across the platform." />
      <form className="card row" onSubmit={add} style={{ alignItems: 'flex-end', marginBottom: 20 }}>
        <Field label="Category name" required><input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={100} /></Field>
        <Field label="Type"><select className="input" value={type} onChange={(e) => setType(e.target.value)}><option value="project">Project type</option><option value="material">Material category</option></select></Field>
        <div className="field"><button className="btn btn-primary" disabled={busy}><Plus size={16} /> Add</button></div>
      </form>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      <div className="grid grid-2">
        {[['project', 'Project types'], ['material', 'Material categories']].map(([t, title]) => (
          <div className="card" key={t}>
            <h3>{title}</h3>
            {list(t).length === 0 && <p className="muted">None yet.</p>}
            {list(t).map((c) => (
              <div className="row-between" key={c.id} style={{ padding: '8px 0', borderBottom: '1px solid #eef2f6' }}>
                <span>{c.name}</span>
                <button className="icon-btn" aria-label={`Delete ${c.name}`} onClick={() => remove(c)}><Trash2 size={17} color="#dc2626" /></button>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
