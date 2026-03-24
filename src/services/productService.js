const prisma = require('../lib/prisma');
const { AppError } = require('../middleware/errorHandler');

const createProduct = async (userId, { name, category, price, stock_quantity, min_threshold }) => {
  if (!name || price === undefined || stock_quantity === undefined) {
    throw new AppError('Name, price, and stock_quantity are required.');
  }

  // Wait, I messed up the replacement logic previously if I am not careful with product creation replacement.
  // Actually, I just need to replace getAllProducts. Let's fix createProduct parameter parsing since PRD changed stock_quantity to stock_total.
  return prisma.product.create({
    data: {
      user_id: userId,
      name,
      category: category || 'OTHER',
      price: parseFloat(price),
      stock_total: parseInt(stock_quantity || 0),
      min_threshold: min_threshold ? parseInt(min_threshold) : 10,
    },
  });
};

const getAllProducts = async (userId, search = '', page = 1, limit = 0) => {
  const where = { user_id: userId, is_deleted: false };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { category: { equals: search.toUpperCase() === 'FERTILIZER' || search.toUpperCase() === 'SEEDS' || search.toUpperCase() === 'PESTICIDE' || search.toUpperCase() === 'OTHER' ? search.toUpperCase() : undefined } }
    ].filter(o => Object.values(o)[0] !== undefined);
  }

  const queryParams = {
    where,
    orderBy: { created_at: 'desc' },
  };

  if (limit > 0) {
    queryParams.skip = (page - 1) * limit;
    queryParams.take = limit;
  }

  const [total, data] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany(queryParams)
  ]);

  const mappedData = data.map((p) => ({
    ...p,
    low_stock: p.stock_total <= p.min_threshold,
  }));

  return limit > 0 ? {
    data: mappedData,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  } : mappedData;
};

const updateProduct = async (userId, id, data) => {
  const product = await prisma.product.findFirst({
    where: { id: parseInt(id), user_id: userId, is_deleted: false },
  });

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.price !== undefined) updateData.price = parseFloat(data.price);
  if (data.stock_quantity !== undefined) updateData.stock_total = parseInt(data.stock_quantity); // Map stock_quantity to stock_total for backward compat
  if (data.min_threshold !== undefined) updateData.min_threshold = parseInt(data.min_threshold);

  return prisma.product.update({
    where: { id: parseInt(id) },
    data: updateData,
  });
};

const deleteProduct = async (userId, id) => {
  const product = await prisma.product.findFirst({
    where: { id: parseInt(id), user_id: userId, is_deleted: false },
  });

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  return prisma.product.update({
    where: { id: parseInt(id) },
    data: { is_deleted: true },
  });
};

module.exports = { createProduct, getAllProducts, updateProduct, deleteProduct };
