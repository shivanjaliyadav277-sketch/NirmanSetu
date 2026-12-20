import { useState } from 'react';
import { Package, ShoppingCart } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Field, Loader, PageHead, Tabs } from '../../components/UI';
import { dateFmt, inr } from '../../utils/format';

/** Material marketplace for clients and contractors: browse, order, track orders. */
export default function Materials() {
  const [tab, setTab] = useState('browse');
  return (
    <>
      <PageHead title="Construction Materials" subtitle="Order cement, steel, bricks and more directly from suppliers." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'browse', label: 'Browse materials' }, { value: 'orders', label: 'My orders' }]} />
      {tab === 'browse' ? <Browse onOrdered={() => setTab('orders')} /> : <MyOrders />}
    </>
  );
}

function Browse({ onOrdered }) {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [item, setItem] = useState(null);
  const { data, loading, error } = useFetch(`/materials?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}`);
  const cats = useFetch('/public/categories');

  return (
    <>
      <div className="filters">
        <input className="input" placeholder="Search materials" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {cats.data?.categories.filter((c) => c.type === 'material').map((c) => <option key={c.id}>{c.name}</option>)}
        </select>
      </div>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.materials.length === 0 && <div className="card"><Empty icon={Package} title="No materials found" text="Try another search or category." /></div>}
      <div className="grid grid-3">
        {data?.materials.map((m) => (
          <div className="card" key={m.id}>
            <div className="row-between"><h4 style={{ margin: 0 }}>{m.name}</h4><span className="badge badge-blue">{m.category}</span></div>
            <p className="muted small" style={{ minHeight: 36 }}>{m.description || 'No description'}</p>
            <div className="row-between"><b style={{ fontSize: 20 }}>{inr(m.price)} <span className="muted small">/ {m.unit}</span></b><span className="muted small">{m.stock} in stock</span></div>
            <p className="muted small">Supplier: {m.business_name || m.supplier_name}{m.supplier_city ? ` · ${m.supplier_city}` : ''}</p>
            <button className="btn btn-primary btn-block" disabled={m.stock < 1} onClick={() => setItem(m)}><ShoppingCart size={16} /> {m.stock < 1 ? 'Out of stock' : 'Order'}</button>
          </div>
        ))}
      </div>
      {item && <OrderForm material={item} onClose={() => setItem(null)} onDone={() => { setItem(null); onOrdered(); }} />}
    </>
  );
}

function OrderForm({ material, onClose, onDone }) {
  const toast = useToast();
  const projects = useFetch('/projects?limit=100');
  const [f, setF] = useState({ quantity: 1, delivery_address: '', project_id: '', note: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrs({});
    try {
      await api.post('/orders', { ...f, material_id: material.id });
      toast.success('Order request sent to the supplier');
      onDone();
    } catch (err) {
      setErrs(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Order: ${material.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label={`Quantity (${material.unit})`} required error={errs.quantity} hint={`${material.stock} available`}>
            <input className="input" type="number" min="1" max={material.stock} value={f.quantity} onChange={set('quantity')} required />
          </Field>
          <Field label="Total price"><input className="input" disabled value={inr(material.price * (Number(f.quantity) || 0))} /></Field>
          <div className="full"><Field label="Delivery address" required error={errs.delivery_address}><input className="input" value={f.delivery_address} onChange={set('delivery_address')} required minLength={5} /></Field></div>
          <Field label="For project (optional)" error={errs.project_id}>
            <select className="input" value={f.project_id} onChange={set('project_id')}>
              <option value="">Not linked to a project</option>
              {projects.data?.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </Field>
          <Field label="Note" error={errs.note}><input className="input" value={f.note} onChange={set('note')} maxLength={500} /></Field>
        </div>
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Sending...' : 'Send order request'}</button></div>
      </form>
    </Modal>
  );
}

function MyOrders() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/orders');

  const cancel = async (o) => {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await api.patch(`/orders/${o.id}/status`, { status: 'cancelled' });
      toast.success('Order cancelled');
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.orders.length === 0 && <div className="card"><Empty icon={ShoppingCart} title="No orders yet" text="Orders you place will be tracked here." /></div>}
      {data?.orders.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Material</th><th>Supplier</th><th>Total</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td><div className="cell-title">#{o.id}</div><div className="cell-sub">{dateFmt(o.created_at)}</div></td>
                  <td>{o.material_name}<div className="cell-sub">{o.quantity} {o.material_unit}{o.project_title ? ` · ${o.project_title}` : ''}</div></td>
                  <td>{o.business_name || o.supplier_name}</td>
                  <td><b>{inr(o.total_price)}</b></td>
                  <td><StatusBadge status={o.status} /></td>
                  <td>{['requested', 'confirmed'].includes(o.status) && <button className="btn btn-outline btn-sm" onClick={() => cancel(o)}>Cancel</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
