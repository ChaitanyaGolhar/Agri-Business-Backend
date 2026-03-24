const transactionService = require('../services/transactionService');

const create = async (req, res, next) => {
  try {
    const transaction = await transactionService.createTransaction(req.user.id, req.body);
    res.status(201).json(transaction);
  } catch (err) {
    next(err);
  }
};

const getAll = async (req, res, next) => {
  try {
    const transactions = await transactionService.getAllTransactions(req.user.id);
    res.json(transactions);
  } catch (err) {
    next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const transaction = await transactionService.getTransactionById(req.user.id, req.params.id);
    res.json(transaction);
  } catch (err) {
    next(err);
  }
};

module.exports = { create, getAll, getById };
