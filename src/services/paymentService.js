const prisma = require('../lib/prisma');
const { AppError } = require('../middleware/errorHandler');

const createPayment = async (userId, { customer_id, transaction_id, amount, payment_mode = 'CASH' }) => {
  if (!customer_id || !amount) {
    throw new AppError('customer_id and amount are required.');
  }

  const payAmount = parseFloat(amount);
  if (payAmount <= 0) {
    throw new AppError('Payment amount must be positive.');
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Verify customer belongs to this user
    const customer = await tx.customer.findFirst({
      where: { id: parseInt(customer_id), user_id: userId, is_deleted: false },
    });
    if (!customer) {
      throw new AppError('Customer not found.', 404);
    }

    // 2. Validate payment doesn't exceed due
    if (payAmount > parseFloat(customer.total_due)) {
      throw new AppError(`Payment ₹${payAmount} exceeds total due ₹${parseFloat(customer.total_due).toFixed(2)}.`);
    }

    // 3. If linked to a transaction, update it
    if (transaction_id) {
      const transaction = await tx.transaction.findFirst({
        where: { id: parseInt(transaction_id), user_id: userId },
      });

      if (!transaction) {
        throw new AppError('Transaction not found.', 404);
      }

      if (transaction.customer_id !== parseInt(customer_id)) {
        throw new AppError('Transaction does not belong to this customer.');
      }

      const remaining = parseFloat(transaction.total_amount) - parseFloat(transaction.paid_amount);
      if (payAmount > remaining) {
        throw new AppError(`Payment exceeds remaining balance of ₹${remaining.toFixed(2)}.`);
      }

      const newPaid = parseFloat(transaction.paid_amount) + payAmount;
      const totalAmt = parseFloat(transaction.total_amount);

      let status = 'PARTIAL';
      if (newPaid >= totalAmt) status = 'PAID';
      else if (newPaid === 0) status = 'UNPAID';

      await tx.transaction.update({
        where: { id: parseInt(transaction_id) },
        data: { paid_amount: newPaid, status },
      });
    }

    // 4. Reduce customer total_due
    const newDue = parseFloat(customer.total_due) - payAmount;
    await tx.customer.update({
      where: { id: parseInt(customer_id) },
      data: { total_due: Math.max(0, newDue) },
    });

    // 5. Create payment record
    const payment = await tx.payment.create({
      data: {
        user_id: userId,
        customer_id: parseInt(customer_id),
        transaction_id: transaction_id ? parseInt(transaction_id) : null,
        amount: payAmount,
        payment_mode: payment_mode || 'CASH',
      },
    });

    return payment;
  });

  return result;
};

const getPaymentSummary = async (userId) => {
  // Total pending dues
  const duesResult = await prisma.customer.aggregate({
    where: { user_id: userId, is_deleted: false },
    _sum: { total_due: true },
  });

  // Total collected payments
  const collectedResult = await prisma.payment.aggregate({
    where: { user_id: userId },
    _sum: { amount: true },
  });

  // Customers with due > 0
  const customersWithDue = await prisma.customer.count({
    where: { user_id: userId, is_deleted: false, total_due: { gt: 0 } },
  });

  return {
    total_pending_due: duesResult._sum.total_due || 0,
    total_collected: collectedResult._sum.amount || 0,
    customers_with_due: customersWithDue,
  };
};

const getHighCreditCustomers = async (userId) => {
  return prisma.customer.findMany({
    where: { user_id: userId, is_deleted: false, total_due: { gt: 0 } },
    select: {
      id: true,
      name: true,
      phone: true,
      total_due: true,
      payments: {
        orderBy: { created_at: 'desc' },
        take: 1,
        select: { created_at: true },
      },
    },
    orderBy: { total_due: 'desc' },
    take: 20,
  });
};

const getPaymentHistory = async (userId, { from, to, customer_id }) => {
  const where = { user_id: userId };

  if (customer_id) {
    where.customer_id = parseInt(customer_id);
  }

  if (from || to) {
    where.created_at = {};
    if (from) where.created_at.gte = new Date(from);
    if (to) where.created_at.lte = new Date(to + 'T23:59:59.999Z');
  }

  return prisma.payment.findMany({
    where,
    include: {
      customer: { select: { id: true, name: true, phone: true } },
    },
    orderBy: { created_at: 'desc' },
    take: 100,
  });
};

module.exports = { createPayment, getPaymentSummary, getHighCreditCustomers, getPaymentHistory };
