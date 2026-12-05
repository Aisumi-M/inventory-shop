const pool = require('../db');

// GET /api/orders
async function getOrders(req, res) {
  try {
    const isAdmin = req.user?.role === 'admin';
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const orderQuery = isAdmin
      ? `
        SELECT
          o.id,
          o.user_id,
          u.username,
          o.total_price,
          o.status,
          o.created_at
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC, o.id DESC
      `
      : `
        SELECT
          o.id,
          o.user_id,
          u.username,
          o.total_price,
          o.status,
          o.created_at
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        WHERE o.user_id = ?
        ORDER BY o.created_at DESC, o.id DESC
      `;

    const [orders] = isAdmin
      ? await pool.query(orderQuery)
      : await pool.query(orderQuery, [userId]);

    if (orders.length === 0) {
      return res.json({ orders: [] });
    }

    const orderIds = orders.map((o) => o.id);
    const placeholders = orderIds.map(() => '?').join(',');

    const [items] = await pool.query(
      `
        SELECT
          oi.id,
          oi.order_id,
          oi.product_id,
          oi.quantity,
          oi.unit_price,
          p.product_name
        FROM order_items oi
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id IN (${placeholders})
        ORDER BY oi.id ASC
      `,
      orderIds
    );

    const itemsByOrderId = new Map();
    for (const item of items) {
      if (!itemsByOrderId.has(item.order_id)) {
        itemsByOrderId.set(item.order_id, []);
      }
      itemsByOrderId.get(item.order_id).push(item);
    }

    const formattedOrders = orders.map((order) => ({
      ...order,
      items: itemsByOrderId.get(order.id) || [],
    }));

    return res.json({ orders: formattedOrders });
  } catch (err) {
    console.error('getOrders error:', err);
    return res.status(500).json({ error: 'Failed to load orders' });
  }
}

// POST /api/orders (ซื้อสินค้าแบบ Transaction + Row Lock)
async function createOrder(req, res) {
  const userId = req.user?.id;
  const rawItems = Array.isArray(req.body.items)
    ? req.body.items
    : req.body.product_id
      ? [{ product_id: req.body.product_id, quantity: req.body.quantity ?? 1 }]
      : [];

  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (rawItems.length === 0) {
    return res.status(400).json({ error: 'At least one item is required' });
  }

  // รวมจำนวนสินค้าที่ซ้ำกันในคำสั่งซื้อเดียวกัน
  const mergedMap = new Map();
  for (const item of rawItems) {
    const productId = Number(item.product_id);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ error: 'Invalid product_id or quantity' });
    }
    mergedMap.set(productId, (mergedMap.get(productId) || 0) + quantity);
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    let totalPrice = 0;
    const orderLines = [];

    for (const [productId, quantity] of mergedMap.entries()) {
      const [rows] = await connection.query(
        'SELECT id, product_name, price, stock_quantity FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      if (rows.length === 0) {
        await connection.rollback();
        return res.status(404).json({ error: `Product #${productId} not found` });
      }

      const product = rows[0];
      const currentStock = Number(product.stock_quantity);
      const unitPrice = Number(product.price);

      if (currentStock < quantity) {
        await connection.rollback();
        return res.status(400).json({
          error: `Insufficient stock for "${product.product_name}". Available: ${currentStock}`,
        });
      }

      const nextStock = currentStock - quantity;
      await connection.query(
        'UPDATE products SET stock_quantity = ? WHERE id = ?',
        [nextStock, productId]
      );

      totalPrice += unitPrice * quantity;
      orderLines.push({
        product_id: productId,
        product_name: product.product_name,
        quantity,
        unit_price: unitPrice,
      });
    }

    const [orderResult] = await connection.query(
      'INSERT INTO orders (user_id, total_price, status) VALUES (?, ?, ?)',
      [userId, Number(totalPrice.toFixed(2)), 'completed']
    );

    const orderId = orderResult.insertId;

    for (const line of orderLines) {
      await connection.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, line.product_id, line.quantity, line.unit_price]
      );
    }

    await connection.commit();
    return res.status(201).json({
      id: orderId,
      user_id: userId,
      total_price: Number(totalPrice.toFixed(2)),
      status: 'completed',
      items: orderLines,
    });
  } catch (err) {
    await connection.rollback();
    console.error('createOrder error:', err);
    return res.status(500).json({ error: 'Failed to create order' });
  } finally {
    connection.release();
  }
}

module.exports = {
  getOrders,
  createOrder,
};