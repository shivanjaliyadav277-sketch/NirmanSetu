import { Link } from 'react-router-dom';
import { ClipboardList, Package, Plus, ShoppingCart } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { ErrorBox, Loader, PageHead, Stat } from '../../components/UI';
import BarChart from '../../components/BarChart';

export default function SupplierOverview() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/dashboard');
  if (loading && !data) return <Loader />;
  const s = data?.stats;
  return (
    <>
      <PageHead title={`Welcome, ${user.name.split(' ')[0]}`} subtitle="Manage your materials and customer orders.">
        <Link to="/supplier/products" className="btn btn-primary"><Plus size={18} /> Add Material</Link>
      </PageHead>
      <ErrorBox text={error} />
      {s && (
        <>
          <div className="grid grid-3">
            <Stat icon={Package} label="Active products" value={s.products} tone="navy" />
            <Stat icon={ShoppingCart} label="Total orders" value={s.orders} tone="orange" />
            <Stat icon={ClipboardList} label="New customer requests" value={s.new_requests} tone="blue" />
          </div>
          <div className="card" style={{ marginTop: 20 }}>
            <div className="card-title"><h3>Orders by status</h3><Link to="/supplier/orders" className="small" style={{ color: 'var(--orange-d)', fontWeight: 600 }}>View orders</Link></div>
            <BarChart data={data.order_counts} colors={{ requested: '#d97706', confirmed: '#2563eb', shipped: '#7c3aed', delivered: '#16a34a', rejected: '#dc2626', cancelled: '#94a3b8' }} empty="No orders yet. Requests from clients and contractors appear here." />
          </div>
        </>
      )}
    </>
  );
}
