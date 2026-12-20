import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Field, Loader, PageHead } from '../../components/UI';
import { inr } from '../../utils/format';

const blank = { name: '', category: '', unit: '', price: '', stock: '', description: '', is_active: 1 };

export default function SupplierProducts() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/materials?mine=1');
  const cats = useFetch('/public/categories');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, {id,...} = edit

  const remove = async (m) => {
    if (!window.confirm(`Delete "${m.name}"?`)) return;
    try {
      const r = await api.delete(`/materials/${m.id}`);
      toast.success(r.data.message);
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHead title="My Materials" subtitle="Add construction materials and keep their details up to date.">
        <button className="btn btn-primary" onClick={() => setEditing({ ...blank })}><Plus size={18} /> Add Material</button>
      </PageHead>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.materials.length === 0 && <div className="card"><Empty title="No materials yet" text="Add your first material so clients and contractors can order it." /></div>}
      {data?.materials.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Material</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.materials.map((m) => (
                <tr key={m.id}>
                  <td><div className="cell-title">{m.name}</div><div className="cell-sub">{m.description}</div></td>
                  <td>{m.category}</td>
                  <td>{inr(m.price)} <span className="cell-sub">/ {m.unit}</span></td>
                  <td>{m.stock}</td>
                  <td><StatusBadge status={m.is_active ? 'active' : 'inactive'} /></td>
                  <td><div className="actions">
                    <button className="btn btn-outline btn-sm" onClick={() => setEditing({ ...m, description: m.description || '' })}><Pencil size={15} /> Edit</button>
                    <button className="icon-btn" aria-label={`Delete ${m.name}`} onClick={() => remove(m)}><Trash2 size={17} color="#dc2626" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <MaterialForm material={editing} categories={cats.data?.categories.filter((c) => c.type === 'material') || []}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
    </>
  );
}

function MaterialForm({ material, categories, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState(material);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const isEdit = !!material.id;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrs({});
    try {
      const body = { name: f.name, category: f.category, unit: f.unit, price: f.price, stock: f.stock, description: f.description, is_active: f.is_active };
      if (isEdit) await api.put(`/materials/${material.id}`, body);
      else await api.post('/materials', body);
      toast.success(isEdit ? 'Material updated' : 'Material added');
      onSaved();
    } catch (err) {
      setErrs(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={isEdit ? 'Edit material' : 'Add material'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <div className="full"><Field label="Material name" required error={errs.name}><input className="input" value={f.name} onChange={set('name')} required minLength={2} /></Field></div>
          <Field label="Category" required error={errs.category}>
            <input className="input" list="material-cats" value={f.category} onChange={set('category')} required />
            <datalist id="material-cats">{categories.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          </Field>
          <Field label="Unit" required error={errs.unit} hint="e.g. bag, kg, tonne"><input className="input" value={f.unit} onChange={set('unit')} required /></Field>
          <Field label="Price per unit (₹)" required error={errs.price}><input className="input" type="number" min="1" step="0.01" value={f.price} onChange={set('price')} required /></Field>
          <Field label="Stock" error={errs.stock}><input className="input" type="number" min="0" value={f.stock} onChange={set('stock')} /></Field>
          <div className="full"><Field label="Description" error={errs.description}><textarea className="input" value={f.description} onChange={set('description')} maxLength={500} /></Field></div>
          {isEdit && (
            <Field label="Visible to customers">
              <select className="input" value={f.is_active ? 1 : 0} onChange={(e) => setF({ ...f, is_active: Number(e.target.value) })}><option value={1}>Yes</option><option value={0}>No (hidden)</option></select>
            </Field>
          )}
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save material'}</button></div>
      </form>
    </Modal>
  );
}
