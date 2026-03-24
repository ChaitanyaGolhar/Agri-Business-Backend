const supplierService = require('../services/supplierService');

const create = async (req, res, next) => {
  try {
    const supplier = await supplierService.createSupplier(req.user.id, req.body);
    res.status(201).json(supplier);
  } catch (err) {
    next(err);
  }
};

const getAll = async (req, res, next) => {
  try {
    const suppliers = await supplierService.getAllSuppliers(req.user.id, req.query.search);
    res.json(suppliers);
  } catch (err) {
    next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const supplier = await supplierService.getSupplierById(req.user.id, req.params.id);
    res.json(supplier);
  } catch (err) {
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const supplier = await supplierService.updateSupplier(req.user.id, req.params.id, req.body);
    res.json(supplier);
  } catch (err) {
    next(err);
  }
};

module.exports = { create, getAll, getById, update };
