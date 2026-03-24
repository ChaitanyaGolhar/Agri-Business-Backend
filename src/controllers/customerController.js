const customerService = require('../services/customerService');

const create = async (req, res, next) => {
  try {
    const customer = await customerService.createCustomer(req.user.id, req.body);
    res.status(201).json(customer);
  } catch (err) {
    next(err);
  }
};

const getAll = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 0;
    const customers = await customerService.getAllCustomers(req.user.id, req.query.search, page, limit);
    res.json(customers);
  } catch (err) {
    next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const customer = await customerService.getCustomerById(req.user.id, req.params.id);
    res.json(customer);
  } catch (err) {
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const customer = await customerService.updateCustomer(req.user.id, req.params.id, req.body);
    res.json(customer);
  } catch (err) {
    next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    await customerService.deleteCustomer(req.user.id, req.params.id);
    res.json({ message: 'Customer deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { create, getAll, getById, update, remove };
