const paymentService = require('../services/paymentService');

const create = async (req, res, next) => {
  try {
    const payment = await paymentService.createPayment(req.user.id, req.body);
    res.status(201).json(payment);
  } catch (err) {
    next(err);
  }
};

const getSummary = async (req, res, next) => {
  try {
    const summary = await paymentService.getPaymentSummary(req.user.id);
    res.json(summary);
  } catch (err) {
    next(err);
  }
};

const getHighCreditCustomers = async (req, res, next) => {
  try {
    const customers = await paymentService.getHighCreditCustomers(req.user.id);
    res.json(customers);
  } catch (err) {
    next(err);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const payments = await paymentService.getPaymentHistory(req.user.id, req.query);
    res.json(payments);
  } catch (err) {
    next(err);
  }
};

module.exports = { create, getSummary, getHighCreditCustomers, getHistory };
