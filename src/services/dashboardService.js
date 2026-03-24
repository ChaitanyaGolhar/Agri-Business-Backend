const prisma = require('../lib/prisma');

const getDashboard = async (userId) => {
  // Total sales
  const salesResult = await prisma.transaction.aggregate({
    where: { user_id: userId },
    _sum: { total_amount: true },
  });

  // Total pending dues
  const duesResult = await prisma.customer.aggregate({
    where: { user_id: userId, is_deleted: false },
    _sum: { total_due: true },
  });

  // Total customers
  const totalCustomers = await prisma.customer.count({
    where: { user_id: userId, is_deleted: false },
  });

  // Low stock products
  const allProducts = await prisma.product.findMany({
    where: { user_id: userId, is_deleted: false },
  });
  const lowStock = allProducts.filter((p) => p.stock_total <= p.min_threshold);

  // Recent transactions
  const recentTransactions = await prisma.transaction.findMany({
    where: { user_id: userId },
    take: 5,
    orderBy: { created_at: 'desc' },
    include: {
      customer: { select: { name: true } },
    },
  });

  // High credit customers (top 5)
  const highCreditCustomers = await prisma.customer.findMany({
    where: { user_id: userId, is_deleted: false, total_due: { gt: 0 } },
    select: { id: true, name: true, phone: true, total_due: true },
    orderBy: { total_due: 'desc' },
    take: 5,
  });

  return {
    total_sales: salesResult._sum.total_amount || 0,
    total_pending_dues: duesResult._sum.total_due || 0,
    total_customers: totalCustomers,
    low_stock_count: lowStock.length,
    low_stock_products: lowStock,
    recent_transactions: recentTransactions,
    high_credit_customers: highCreditCustomers,
  };
};

module.exports = { getDashboard };
