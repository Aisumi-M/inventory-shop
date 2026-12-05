const pool = require('../db');

// GET /api/products
async function getProducts(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM products ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/products/:id
async function getProductById(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/products
async function createProduct(req, res) {
  const { product_name, price, stock_quantity, category } = req.body;
  const numericPrice = Number(price);
  const numericStock = Number(stock_quantity);

  if (!product_name || Number.isNaN(numericPrice) || Number.isNaN(numericStock)) {
    return res.status(400).json({ error: 'Valid product_name, price, and stock_quantity are required' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO products (product_name, price, stock_quantity, category) VALUES (?, ?, ?, ?)',
      [product_name.trim(), numericPrice, numericStock, category || 'General']
    );

    res.status(201).json({
      id: result.insertId,
      product_name: product_name.trim(),
      price: numericPrice,
      stock_quantity: numericStock,
      category: category || 'General',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PUT /api/products/:id
async function updateProduct(req, res) {
  const { id } = req.params;
  const { product_name, price, stock_quantity, category } = req.body;

  try {
    const [result] = await pool.query(
      `UPDATE products
       SET product_name = COALESCE(?, product_name),
           price = COALESCE(?, price),
           stock_quantity = COALESCE(?, stock_quantity),
           category = COALESCE(?, category)
       WHERE id = ?`,
      [
        product_name != null ? product_name.trim() : null,
        price != null ? Number(price) : null,
        stock_quantity != null ? Number(stock_quantity) : null,
        category ?? null,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ message: 'Product updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/products/:id
async function deleteProduct(req, res) {
  const { id } = req.params;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query('DELETE FROM order_items WHERE product_id = ?', [id]);
    const [result] = await connection.query('DELETE FROM products WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Product not found' });
    }

    await connection.commit();
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    await connection.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    connection.release();
  }
}
// PATCH /api/products/:id/stock
async function adjustStock(req, res) {
  const { id } = req.params;
  const qtyToRemove = Number(req.body.quantity);

  if (!Number.isInteger(qtyToRemove) || qtyToRemove <= 0) {
    return res.status(400).json({ error: 'Quantity must be a positive integer' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT id, product_name, stock_quantity FROM products WHERE id = ? FOR UPDATE',
      [id]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Product not found' });
    }

    const currentStock = Number(rows[0].stock_quantity);
    if (currentStock < qtyToRemove) {
      await connection.rollback();
      return res.status(400).json({
        error: `Cannot remove ${qtyToRemove} items. Only ${currentStock} left in stock`,
      });
    }

    const nextStock = currentStock - qtyToRemove;
    await connection.query(
      'UPDATE products SET stock_quantity = ? WHERE id = ?',
      [nextStock, id]
    );

    await connection.commit();
    res.json({
      id: Number(id),
      product_name: rows[0].product_name,
      removed_quantity: qtyToRemove,
      stock_quantity: nextStock,
    });
  } catch (err) {
    await connection.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    connection.release();
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
};