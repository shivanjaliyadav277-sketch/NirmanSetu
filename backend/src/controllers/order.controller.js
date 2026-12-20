const { pool, withTransaction } = require('../config/db');
const { ApiError, asyncHandler, notify, toInt } = require('../utils/helpers');

const ORDER_STATUSES = ['requested', 'confirmed', 'shipped', 'delivered', 'rejected', 'cancelled'];

// What the supplier may do next, by current status
const SUPPLIER_NEXT = {
  requested: ['confirmed', 'rejected'],
  confirmed: ['shipped', 'rejected'],
  shipped: ['delivered'],
};
// Buyers can only cancel before the goods are shipped
const BUYER_NEXT = { requested: ['cancelled'], confirmed: ['cancelled'] };

const SELECT = `
  SELECT o.*, m.name AS material_name, m.unit AS material_unit,
         b.name AS buyer_name, b.role AS buyer_role, b.phone AS buyer_phone,
         s.name AS supplier_name, sp.business_name, p.title AS project_title
  FROM orders o
  JOIN materials m ON m.id = o.material_id
  JOIN users b ON b.id = o.buyer_id
  JOIN users s ON s.id = o.supplier_id
  LEFT JOIN supplier_profiles sp ON sp.user_id = o.supplier_id
  LEFT JOIN projects p ON p.id = o.project_id`;

// POST /orders  (client, contractor)
exports.create = asyncHandler(async (req, res) => {
  const { material_id, quantity, delivery_address, note, project_id } = req.body;
  const [[m]] = await pool.query('SELECT * FROM materials WHERE id = ? AND is_active = 1', [material_id]);
  if (!m) throw new ApiError(404, 'This material is not available');
  if (m.stock < quantity) throw new ApiError(400, `Only ${m.stock} ${m.unit} in stock`);

  if (project_id) {
    const [ok] = await pool.query('SELECT id FROM projects WHERE id = ? AND (client_id = ? OR contractor_id = ?)', [
      project_id, req.user.id, req.user.id,
    ]);
    if (!ok.length) throw new ApiError(400, 'Choose one of your own projects or leave it empty');
  }

  const [r] = await pool.query(
    `INSERT INTO orders (material_id, supplier_id, buyer_id, project_id, quantity, unit_price, total_price, delivery_address, note)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [m.id, m.supplier_id, req.user.id, project_id || null, quantity, m.price, m.price * quantity, delivery_address, note || null]
  );
  await notify(m.supplier_id, 'New material request', `${req.user.name} requested ${quantity} x ${m.name}.`, 'order', '/supplier/orders');
  const [[order]] = await pool.query(`${SELECT} WHERE o.id = ?`, [r.insertId]);
  res.status(201).json({ message: 'Order request sent to the supplier', order });
});

// GET /orders?status=  suppliers see requests for their items, buyers see their own orders
exports.list = asyncHandler(async (req, res) => {
  const col = req.user.role === 'supplier' ? 'o.supplier_id' : 'o.buyer_id';
  const params = [req.user.id];
  let extra = '';
  if (ORDER_STATUSES.includes(req.query.status)) {
    extra = 'AND o.status = ?';
    params.push(req.query.status);
  }
  const [rows] = await pool.query(`${SELECT} WHERE ${col} = ? ${extra} ORDER BY o.created_at DESC LIMIT 200`, params);
  res.json({ orders: rows });
});

// PATCH /orders/:id/status  (supplier owner or buyer)
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const id = toInt(req.params.id);

  const order = await withTransaction(async (conn) => {
    const [[o]] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [id]);
    if (!o) throw new ApiError(404, 'Order not found');

    const isSupplier = req.user.id === o.supplier_id;
    const isBuyer = req.user.id === o.buyer_id;
    if (!isSupplier && !isBuyer) throw new ApiError(403, 'You cannot change this order');

    const allowed = (isSupplier ? SUPPLIER_NEXT : BUYER_NEXT)[o.status] || [];
    if (!allowed.includes(status)) throw new ApiError(400, `An order that is ${o.status} cannot be set to ${status}`);

    // Stock is taken when the supplier confirms and given back if a confirmed order is cancelled/rejected
    if (o.status === 'requested' && status === 'confirmed') {
      const [[m]] = await conn.query('SELECT stock FROM materials WHERE id = ? FOR UPDATE', [o.material_id]);
      if (m.stock < o.quantity) throw new ApiError(400, `Not enough stock. Only ${m.stock} available`);
      await conn.query('UPDATE materials SET stock = stock - ? WHERE id = ?', [o.quantity, o.material_id]);
    }
    if (o.status !== 'requested' && ['rejected', 'cancelled'].includes(status)) {
      await conn.query('UPDATE materials SET stock = stock + ? WHERE id = ?', [o.quantity, o.material_id]);
    }

    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    return { ...o, status, isSupplier };
  });

  const other = order.isSupplier ? order.buyer_id : order.supplier_id;
  let link = '/supplier/orders';
  if (order.isSupplier) {
    const [[buyer]] = await pool.query('SELECT role FROM users WHERE id = ?', [order.buyer_id]);
    link = `/${buyer.role}/materials`;
  }
  await notify(other, `Order ${status}`, `Order #${id} is now ${status}.`, 'order', link);
  res.json({ message: `Order marked as ${status}` });
});

exports.ORDER_STATUSES = ORDER_STATUSES;
