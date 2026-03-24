const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.post('/', productController.create);
router.get('/', productController.getAll);
router.put('/:id', productController.update);
router.delete('/:id', productController.remove);

module.exports = router;
