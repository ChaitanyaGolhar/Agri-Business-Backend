const prisma = require('../lib/prisma');
const { AppError } = require('../middleware/errorHandler');

const createSupplier = async (userId, data) => {
  return prisma.supplier.create({
    data: {
      ...data,
      user_id: userId
    }
  });
};

const getAllSuppliers = async (userId, search = '') => {
  return prisma.supplier.findMany({
    where: {
      user_id: userId,
      OR: search ? [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } }
      ] : undefined
    },
    orderBy: { created_at: 'desc' }
  });
};

const getSupplierById = async (userId, supplierId) => {
  const supplier = await prisma.supplier.findUnique({
    where: { id: Number(supplierId) }
  });

  if (!supplier || supplier.user_id !== userId) {
    throw new AppError('Supplier not found', 404);
  }

  return supplier;
};

const updateSupplier = async (userId, supplierId, data) => {
  await getSupplierById(userId, supplierId); // Verify ownership

  return prisma.supplier.update({
    where: { id: Number(supplierId) },
    data
  });
};

module.exports = {
  createSupplier,
  getAllSuppliers,
  getSupplierById,
  updateSupplier
};
