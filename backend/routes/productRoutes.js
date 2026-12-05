const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
} = require('../controllers/productController');

// เปิดให้ดูรายการสินค้าได้ทั่วไป
router.get('/', getProducts);
router.get('/:id', getProductById);

// ตัวอย่างการจำกัดสิทธิ์เฉพาะ admin (ถ้ายังอยากเทสแบบไม่ต้องล็อกอิน ให้เอา authenticateToken, authorizeRole('admin') ออกชั่วคราวได้)
router.post('/', authenticateToken, authorizeRole('admin'), createProduct);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateProduct);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteProduct);
router.patch('/:id/stock', authenticateToken, authorizeRole('admin'), adjustStock);
module.exports = router;