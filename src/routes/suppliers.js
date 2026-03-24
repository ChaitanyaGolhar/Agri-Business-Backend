const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const authMiddleware = require('../middleware/auth');
const validate = require('../middleware/validate');
const { supplierSchema } = require('../validators/schemas');

router.use(authMiddleware);

router.post('/', validate(supplierSchema), supplierController.create);
router.get('/', supplierController.getAll);
router.get('/:id', supplierController.getById);
router.put('/:id', validate(supplierSchema), supplierController.update);

module.exports = router;
