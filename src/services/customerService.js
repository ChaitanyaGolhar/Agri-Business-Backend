const prisma = require('../lib/prisma');
const { AppError } = require('../middleware/errorHandler');

const createCustomer = async (userId, { name, phone, address }) => {
  if (!name || !phone) {
    throw new AppError('Name and phone are required.');
  }

  const existing = await prisma.customer.findUnique({
    where: { phone_user_id: { phone, user_id: userId } },
  });

  if (existing && !existing.is_deleted) {
    throw new AppError('Customer with this phone already exists.', 409);
  }

  if (existing && existing.is_deleted) {
    return prisma.customer.update({
      where: { id: existing.id },
      data: { name, address, is_deleted: false },
    });
  }

  return prisma.customer.create({
    data: { user_id: userId, name, phone, address },
  });
};

const getAllCustomers = async (userId, search = '', page = 1, limit = 0) => {
  const where = { user_id: userId, is_deleted: false };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
    ];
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
    prisma.customer.count({ where }),
    prisma.customer.findMany(queryParams)
  ]);

  return limit > 0 ? {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  } : data;
};

const getCustomerById = async (userId, id) => {
  const customer = await prisma.customer.findFirst({
    where: { id: parseInt(id), user_id: userId, is_deleted: false },
    include: {
      transactions: {
        orderBy: { created_at: 'desc' },
        include: {
          items: {
            include: { product: { select: { name: true, category: true } } },
          },
        },
      },
      payments: {
        orderBy: { created_at: 'desc' },
      },
    },
  });

  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }

  return customer;
};

const updateCustomer = async (userId, id, { name, phone, address }) => {
  const customer = await prisma.customer.findFirst({
    where: { id: parseInt(id), user_id: userId, is_deleted: false },
  });

  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }

  if (phone && phone !== customer.phone) {
    const existing = await prisma.customer.findUnique({
      where: { phone_user_id: { phone, user_id: userId } },
    });
    if (existing) {
      throw new AppError('Phone number already in use.', 409);
    }
  }

  return prisma.customer.update({
    where: { id: parseInt(id) },
    data: { name, phone, address },
  });
};

const deleteCustomer = async (userId, id) => {
  const customer = await prisma.customer.findFirst({
    where: { id: parseInt(id), user_id: userId, is_deleted: false },
  });

  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }

  return prisma.customer.update({
    where: { id: parseInt(id) },
    data: { is_deleted: true },
  });
};

module.exports = {
  createCustomer,
  getAllCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};
