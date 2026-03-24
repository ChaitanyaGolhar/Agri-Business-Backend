const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.post('/', paymentController.create);
router.get('/summary', paymentController.getSummary);
router.get('/high-credit-customers', paymentController.getHighCreditCustomers);
router.get('/history', paymentController.getHistory);

module.exports = router;
