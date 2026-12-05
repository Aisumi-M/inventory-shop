const pool = require('../db');

async function createOrder(req, res) {
    const userId = req.user.id;
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Order items are required' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        let totalPrice = 0;
        const validatedItems = [];

        for (const item of items) {
            const qty = Number(item.quantity);
            if (!item.product_id || !Number.isInteger(qty) || qty <= 0) {
                throw new Error('Invalid product_id or quantity');
            }

            const [rows] = await connection.query(
                'SELECT id, product_name, price, stock_quantity FROM products WHERE id = ? FOR UPDATE',
                [item.product_id]
            );

            if (rows.length === 0) {
                throw new Error(`Product ID ${item.product_id} not found`);
            }

            const product = rows[0];
            if (product.stock_quantity < qty) {
                throw new Error(`Insufficient stock for ${product.product_name}`);
            }

            totalPrice += Number(product.price) * qty;
            validatedItems.push({
                product_id: product.id,
                quantity: qty,
                unit_price: product.price,
            });
        }

        const [orderResult] = await connection.query(
            'INSERT INTO orders (user_id, total_price, status) VALUES (?, ?, ?)',
            [userId, totalPrice, 'completed']
        );
        const orderId = orderResult.insertId;

        for (const vItem of validatedItems) {
            await connection.query(
                'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
                [orderId, vItem.product_id, vItem.quantity, vItem.unit_price]
            );

            await connection.query(
                'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
                [vItem.quantity, vItem.product_id]
            );
        }

        await connection.commit();
        res.status(201).json({ order_id: orderId, total_price: totalPrice, status: 'completed' });
    } catch (err) {
        await connection.rollback();
        res.status(400).json({ error: err.message });
    } finally {
        connection.release();
    }
}

async function getOrders(req, res) {
    try {
        const isAdmin = req.user.role === 'admin';
        const query = isAdmin
            ? `SELECT o.id AS order_id, o.total_price, o.status, o.created_at,
                u.username, p.product_name, oi.quantity, oi.unit_price
         FROM orders o
         JOIN users u ON o.user_id = u.id
         JOIN order_items oi ON o.id = oi.order_id
         JOIN products p ON oi.product_id = p.id
         ORDER BY o.created_at DESC, o.id DESC`
            : `SELECT o.id AS order_id, o.total_price, o.status, o.created_at,
                u.username, p.product_name, oi.quantity, oi.unit_price
         FROM orders o
         JOIN users u ON o.user_id = u.id
         JOIN order_items oi ON o.id = oi.order_id
         JOIN products p ON oi.product_id = p.id
         WHERE o.user_id = ?
         ORDER BY o.created_at DESC, o.id DESC`;

        const params = isAdmin ? [] : [req.user.id];
        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

module.exports = { createOrder, getOrders };