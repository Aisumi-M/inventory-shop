const pool = require('../db');

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function parseNonNegativeNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function parseNonNegativeInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
}

// GET /api/products (Show only products is open is_active = 1)
async function getProducts(req, res) {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();

    let sql = `
      SELECT id, product_name, category, price, stock_quantity, is_active, created_at
      FROM products
      WHERE is_active = 1
    `;
    const params = [];

    if (search) {
      sql += 'AND product_name LIKE ?';
      params.push(`%${search}%`);
    }
    if (category && category.toLocaleLowerCase() !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    sql += 'ORDER BY id DESC';

    const [rows] = await pool.query(sql, params);
    return res.json({ products: rows });
  } catch (err) {
    console.error('getProducts error:', err);
    return res.status(500).json({ error: 'Failed to load products' });
  }
}

// POST /api/products (Admin create new products)
async function createProduct(req, res) {
  try {
    const productName = String(req.body.product_name || '').trim();
    const category = String(req.body.category || 'General').trim() || 'General';
    const price = parseNonNegativeNumber(req.body.price);
    const stockQuantity = parseNonNegativeInt(req.body.stock_quantity ?? 0);

    if (!productName) {
      return res.status(400).json({ error: 'Product name is required' });
    }
    if (price === null) {
      return res.status(400).json({ error: 'Price must be a valid non-negative number' });
    }
    if (stockQuantity === null) {
      return res.status(400).json({ error: 'Stock quantity must be a non-negative integer' });
    }

    const [result] = await pool.query(
      `
        INSERT INTO products (product_name, category, price, stock_quantity, is_active)
        VALUES (?, ?, ?, ?, 1)
      `,
      [productName, category, Number(price.toFixed(2)), stockQuantity]
    );

    const [rows] = await pool.query(
      `
        SELECT id, product_name, category, price, stock_quantity, is_active, created_at
        FROM products
        WHERE id = ?
      `,
      [result.insertId]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('createProduct error:', err);
    return res.status(500).json({ error: 'Failed to create product' });
  }
}

// PUT /api/products/:id (Admin edits product information)
async function updateProduct(req, res) {
  try {
    const productId = parseNonNegativeInt(req.params.id);
    if (!productId) {
      return res.status(400).json({ error: 'Invalid product id' });
    }

    const productName = String(req.body.product_name || '').trim();
    const category = String(req.body.category || '').trim();
    const price = parseNonNegativeNumber(req.body.price);
    const stockQuantity =
      req.body.stock_quantity !== undefined
        ? parseNonNegativeInt(req.body.stock_quantity)
        : undefined;
    if (!productName) {
      return res.status(400).json({ error: 'Product name is required' });
    }
    if (!category) {
      return res.status(400).json({ error: 'Category is required' });
    }
    if (price === null) {
      return res.status(400).json({ error: 'Price must be a valid non-negative number' });
    }
    if (req.body.stock_quantity !== undefined && stockQuantity === null) {
      return res.status(400).json({ error: 'Stock quantity must be a non-negative integer' });
    }

    const [existingRows] = await pool.query(
      'SELECT id, stock_quantity FROM products WHERE id = ? AND is_active = 1',
      [productId]
    );
    if (existingRows.length === 0) {
      return res.status(404), json({ error: 'Product not found' });
    }

    const nextStock =
      stockQuantity !== undefined ? stockQuantity : Number(existingRows[0].stock_quantity);

    await pool.query(
      `
        UPDATE products
        SET product_name = ?, category = ?, price = ?, stock_quantity = ?
        WHERE id = ? AND is_active = 1
      `,
      [productName, category, Number(price.toFixed(2)), nextStock, productId]
    );

    const [updatedRows] = await pool.query(
      `
        SELECT id, product_name, category, price, stock_quantity, is_active, created_at
        FROM products
        WHERE id = ?
      `,
      [productId]
    );
    return res.json(updatedRows[0]);
  } catch (err) {
    console.error('updateProduct error', err);
    return res.status(500).json({ error: 'Failed to update product' });
  }
}

// PATCH /api/products/:id/stock (Admin adjusts stock levels according to the quantity)
async function adjustProductStock(req, res) {
  const connection = await pool.getConnection();
  try {
    const productId = parsePositiveInt(req.params.id);
    const qtyToRemove = parsePositiveInt(req.body.quantity);

    if (!productId) {
      return res.status(400).json({ error: 'Invalid product id' });
    }
    if (!qtyToRemove) {
      return res.status(400).json({ error: 'Quantity must be a positive integer' });
    }
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT id, product_name, stock_quantity FROM products WHERE id = ? AND is_active = 1 FOR UPDATE',
      [productId]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Product not found' });
    }
    const currentStock = Number(rows[0].stock_quantity);
    if (currentStock < qtyToRemove) {
      await connection.rollback();
      return res.status(400).json({ erro: `Insufficient stcok. Current stock: ${currentStock}`, });
    }

    const nextStock = currentStock - qtyToRemove;
    await connection.query(
      'UPDATE products SET stock_quantity = ? WHERE id = ?',
      [nextStock, productId]
    );

    await connection.commit();

    return res.json({
      id: rows[0].id,
      product_name: rows[0].product_name,
      removed_quantity: qtyToRemove,
      stock_quantity: nextStock,
    })
  } catch (err) {
    await connection.rollback();
    console.error('adjustProductStock error', err);
    return res.status(500).json({ error: 'Failed to update stock' });
  } finally {
    connection.release();
  }
}

// DELETE /api/products/:id (Admin hides products using "soft delete": is_active = 0)
async function softDeleteProduct(req, res) {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      return res.status(400).json({ error: 'Invalid product id' });
    }

    const [rows] = await pool.query(
      'SELECT id, product_name FROM products WHERE id = ? AND is_active = 1',
      [productId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await pool.query(
      'UPDATE products SET is_active = 0 WHERE id = ?',
      [productId]
    );

    return res.json({
      message: 'Product deactivated successfully',
      id: productId,
    });
  } catch (err) {
    console.error('softDeleteProduct error:', err);
    return res.status(500).json({ error: 'Failed to delete product' });
  }
}

module.exports = {
  getProducts,
  createProduct,
  updateProduct,
  adjustProductStock,
  softDeleteProduct,
};