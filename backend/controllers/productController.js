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
  try {
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};