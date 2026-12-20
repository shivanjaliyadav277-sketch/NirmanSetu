import { useState } from 'react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { Empty, ErrorBox, Loader, PageHead, Tabs } from '../../components/UI';
import { dateFmt, inr } from '../../utils/format';

// What the supplier can do next for each status: [new status, button label, style]
const ACTIONS = {
  requested: [['confirmed', 'Confirm', 'btn-success'], ['rejected', 'Reject', 'btn-outline']],
  confirmed: [['shipped', 'Mark shipped', 'btn-navy'], ['rejected', 'Cancel order', 'btn-outline']],
  shipped: [['delivered', 'Mark delivered', 'btn-success']],
};

export default function SupplierOrders() {
  const toast = useToast();
  const [status, setStatus] = useState('requested');
  const { data, loading, error, reload } = useFetch(`/orders?status=${status}`);
  const [busy, setBusy] = useState(false);

  const change = async (o, next) => {
    if ((next === 'rejected') && !window.confirm('Are you sure?')) return;
    setBusy(true);
    try {
      await api.patch(`/orders/${o.id}/status`, { status: next });
      toast.success(`Order #${o.id} marked as ${next}`);
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Orders & Customer Requests" subtitle="Requests from clients and contractors. Confirm them and track delivery." />
      <Tabs value={status} onChange={setStatus} tabs={[
        { value: 'requested', label: 'Customer requests' }, { value: 'confirmed', label: 'Confirmed' }, { value: 'shipped', label: 'Shipped' },
        { value: 'delivered', label: 'Delivered' }, { value: '', label: 'All' },
      ]} />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.orders.length === 0 && <div className="card"><Empty title="No orders here" text="New requests from customers will show up in this list." /></div>}
      {data?.orders.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Material</th><th>Customer</th><th>Delivery</th><th>Total</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td><div className="cell-title">#{o.id}</div><div className="cell-sub">{dateFmt(o.created_at)}</div></td>
                  <td>{o.material_name}<div className="cell-sub">{o.quantity} {o.material_unit} × {inr(o.unit_price)}</div></td>
                  <td>{o.buyer_name}<div className="cell-sub">{o.buyer_role}{o.buyer_phone ? ` · ${o.buyer_phone}` : ''}</div></td>
                  <td>{o.delivery_address}{o.project_title && <div className="cell-sub">For: {o.project_title}</div>}{o.note && <div className="cell-sub">“{o.note}”</div>}</td>
                  <td><b>{inr(o.total_price)}</b></td>
                  <td><StatusBadge status={o.status} /></td>
                  <td><div className="actions">
                    {(ACTIONS[o.status] || []).map(([next, label, cls]) => (
                      <button key={next} className={`btn ${cls} btn-sm`} disabled={busy} onClick={() => change(o, next)}>{label}</button>
                    ))}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
