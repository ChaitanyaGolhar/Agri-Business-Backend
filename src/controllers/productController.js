const productService = require('../services/productService');

const create = async (req, res, next) => {
  try {
    const product = await productService.createProduct(req.user.id, req.body);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
};

const getAll = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 0;
    const products = await productService.getAllProducts(req.user.id, req.query.search, page, limit);
    res.json(products);
  } catch (err) {
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const product = await productService.updateProduct(req.user.id, req.params.id, req.body);
    res.json(product);
  } catch (err) {
    next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    await productService.deleteProduct(req.user.id, req.params.id);
    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { create, getAll, update, remove };
