const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchaseController');
const authMiddleware = require('../middleware/auth');
const validate = require('../middleware/validate');
const { purchaseSchema } = require('../validators/schemas');

router.use(authMiddleware);

router.post('/', validate(purchaseSchema), purchaseController.create);
router.get('/', purchaseController.getAll);

module.exports = router;
