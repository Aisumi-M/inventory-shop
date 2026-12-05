const express = require('express');
const { getOrders, createOrder } = require('../controllers/orderController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, getOrders);
router.post('/', authenticateToken, createOrder);

module.exports = router;