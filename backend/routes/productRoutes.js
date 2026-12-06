const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const {
  getProducts,
  createProduct,
  updateProduct,
  adjustProductStock,
  softDeleteProduct,
} = require('../controllers/productController');

router.get('/', getProducts);
router.post('/', authenticateToken, authorizeRole('admin'), createProduct);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateProduct);
router.patch('/:id/stock', authenticateToken, authorizeRole('admin'), adjustProductStock);
router.delete('/:id', authenticateToken, authorizeRole('admin'), softDeleteProduct);

module.exports = router;