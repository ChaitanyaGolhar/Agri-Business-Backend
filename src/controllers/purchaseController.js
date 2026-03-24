const purchaseService = require('../services/purchaseService');

const create = async (req, res, next) => {
  try {
    const purchase = await purchaseService.createPurchase(req.user.id, req.body);
    res.status(201).json(purchase);
  } catch (err) {
    next(err);
  }
};

const getAll = async (req, res, next) => {
  try {
    const purchases = await purchaseService.getAllPurchases(req.user.id);
    res.json(purchases);
  } catch (err) {
    next(err);
  }
};

module.exports = { create, getAll };
