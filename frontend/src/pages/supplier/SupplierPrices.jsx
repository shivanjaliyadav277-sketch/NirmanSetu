import { useState } from 'react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useToast } from '../../context/ToastContext';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';

/** Quick price and stock editing for all materials in one table. */
export default function SupplierPrices() {
  const { data, loading, error, reload } = useFetch('/materials?mine=1');
  return (
    <>
      <PageHead title="Prices & Stock" subtitle="Change the price or stock of a material and save it right here." />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.materials.length === 0 && <div className="card"><Empty title="No materials yet" text="Add materials first from My Materials." /></div>}
      {data?.materials.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Material</th><th>Unit</th><th>Price (₹)</th><th>Stock</th><th /></tr></thead>
            <tbody>{data.materials.map((m) => <Row key={`${m.id}-${m.updated_at}`} m={m} onSaved={reload} />)}</tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Row({ m, onSaved }) {
  const toast = useToast();
  const [price, setPrice] = useState(m.price);
  const [stock, setStock] = useState(m.stock);
  const [busy, setBusy] = useState(false);
  const changed = Number(price) !== Number(m.price) || Number(stock) !== Number(m.stock);

  const save = async () => {
    setBusy(true);
    try {
      await api.patch(`/materials/${m.id}/price`, { price, stock });
      toast.success(`${m.name} updated`);
      onSaved();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr>
      <td><div className="cell-title">{m.name}</div><div className="cell-sub">{m.category}</div></td>
      <td>{m.unit}</td>
      <td><input className="input" type="number" min="1" step="0.01" style={{ width: 120 }} value={price} onChange={(e) => setPrice(e.target.value)} aria-label={`Price of ${m.name}`} /></td>
      <td><input className="input" type="number" min="0" style={{ width: 110 }} value={stock} onChange={(e) => setStock(e.target.value)} aria-label={`Stock of ${m.name}`} /></td>
      <td><button className="btn btn-navy btn-sm" disabled={!changed || busy} onClick={save}>{busy ? 'Saving...' : 'Save'}</button></td>
    </tr>
  );
}
