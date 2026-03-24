const prisma = require('../lib/prisma');
const { AppError } = require('../middleware/errorHandler');

const createTransaction = async (userId, { customer_id, items, paid_amount = 0 }) => {
  if (!customer_id || !items || !Array.isArray(items) || items.length === 0) {
    throw new AppError('customer_id and at least one item are required.');
  }

  const paidAmt = parseFloat(paid_amount) || 0;
  if (paidAmt < 0) {
    throw new AppError('Paid amount cannot be negative.');
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Verify customer belongs to this user
    const customer = await tx.customer.findFirst({
      where: { id: parseInt(customer_id), user_id: userId, is_deleted: false }
    });
    if (!customer) {
      throw new AppError('Customer not found.', 404);
    }

    let totalAmount = 0;
    const itemsToCreate = [];
    const batchesToUpdate = [];
    const productsToUpdate = [];

    // 2. Process each requested item
    for (const item of items) {
      const product = await tx.product.findFirst({
        where: { id: parseInt(item.product_id), user_id: userId, is_deleted: false }
      });

      if (!product) {
        throw new AppError(`Product with id ${item.product_id} not found.`, 404);
      }

      let requestedQty = parseInt(item.quantity);
      if (requestedQty <= 0) {
        throw new AppError(`Quantity must be positive for product "${product.name}".`);
      }

      // Fetch active batches for this product, ordered by creation (FIFO)
      const activeBatches = await tx.productBatch.findMany({
        where: {
          product_id: product.id,
          user_id: userId,
          status: 'ACTIVE',
          quantity_remaining: { gt: 0 }
        },
        orderBy: { created_at: 'asc' }
      });

      // Calculate total available stock across active batches
      const totalAvailable = activeBatches.reduce((sum, b) => sum + b.quantity_remaining, 0);

      if (requestedQty > totalAvailable) {
        throw new AppError(
          `Insufficient stock for "${product.name}". Available: ${totalAvailable}, Requested: ${requestedQty}`
        );
      }

      let remainingToDeduct = requestedQty;

      // FIFO Deduction Logic
      for (const batch of activeBatches) {
        if (remainingToDeduct <= 0) break;

        const deductQty = Math.min(remainingToDeduct, batch.quantity_remaining);
        
        itemsToCreate.push({
          product_id: product.id,
          batch_id: batch.id,
          quantity: deductQty,
          selling_price: batch.selling_price,
          purchase_price: batch.purchase_price
        });

        batchesToUpdate.push({
          id: batch.id,
          qty_to_decrement: deductQty
        });

        totalAmount += deductQty * parseFloat(batch.selling_price);
        remainingToDeduct -= deductQty;
      }

      productsToUpdate.push({
        id: product.id,
        qty_to_decrement: requestedQty
      });
    }

    // 3. Validate paid_amount
    if (paidAmt > totalAmount) {
      throw new AppError(`Paid amount (₹${paidAmt}) cannot exceed total amount (₹${totalAmount}).`);
    }

    // 4. Determine status
    let status = 'UNPAID';
    if (paidAmt === totalAmount) status = 'PAID';
    else if (paidAmt > 0) status = 'PARTIAL';

    // 5. Execute Batch Updates
    for (const update of batchesToUpdate) {
      await tx.productBatch.update({
        where: { id: update.id },
        data: { quantity_remaining: { decrement: update.qty_to_decrement } }
      });
    }

    // 6. Execute Product Updates (cache)
    for (const update of productsToUpdate) {
      await tx.product.update({
        where: { id: update.id },
        data: { stock_total: { decrement: update.qty_to_decrement } }
      });
    }

    // 7. Create Transaction and Transaction Items
    const transaction = await tx.transaction.create({
      data: {
        user_id: userId,
        customer_id: parseInt(customer_id),
        total_amount: totalAmount,
        paid_amount: paidAmt,
        status,
        items: {
          create: itemsToCreate
        }
      },
      include: { items: true }
    });

    // 8. Create InventoryLogs (now that we have transaction.id as reference)
    for (const item of itemsToCreate) {
      await tx.inventoryLog.create({
        data: {
          user_id: userId,
          product_id: item.product_id,
          batch_id: item.batch_id,
          type: 'SALE',
          quantity_change: -item.quantity, // Negative for sales
          reference_id: transaction.id
        }
      });
    }

    // 9. Update customer.total_due
    const dueIncrease = totalAmount - paidAmt;
    if (dueIncrease > 0) {
      await tx.customer.update({
        where: { id: parseInt(customer_id) },
        data: { total_due: { increment: dueIncrease } }
      });
    }

    return transaction;
  });

  return result;
};

const getAllTransactions = async (userId) => {
  return prisma.transaction.findMany({
    where: { user_id: userId },
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      items: {
        include: {
          product: { select: { name: true } },
          batch: { select: { batch_number: true } }
        }
      }
    },
    orderBy: { created_at: 'desc' },
  });
};

const getTransactionById = async (userId, id) => {
  const transaction = await prisma.transaction.findFirst({
    where: { id: parseInt(id), user_id: userId },
    include: {
      customer: { select: { id: true, name: true, phone: true, address: true } },
      items: {
        include: {
          product: { select: { name: true, category: true } },
          batch: { select: { batch_number: true, expiry_date: true } }
        },
      },
      payments: {
        orderBy: { created_at: 'desc' },
      },
    },
  });

  if (!transaction) {
    throw new AppError('Transaction not found.', 404);
  }

  return transaction;
};

module.exports = { createTransaction, getAllTransactions, getTransactionById };
