const prisma = require('../lib/prisma');

const createPurchase = async (userId, data) => {
  const { supplier_id, total_amount, items } = data;

  return prisma.$transaction(async (tx) => {
    // 1. Create Purchase
    const purchase = await tx.purchase.create({
      data: {
        user_id: userId,
        supplier_id,
        total_amount
      }
    });

    for (const item of items) {
      // 2. Create ProductBatch
      const batch = await tx.productBatch.create({
        data: {
          user_id: userId,
          product_id: item.product_id,
          batch_number: item.batch_number,
          lot_number: item.lot_number,
          purchase_price: item.purchase_price,
          selling_price: item.selling_price,
          quantity_remaining: item.quantity,
          original_quantity: item.quantity,
          manufacture_date: item.manufacture_date ? new Date(item.manufacture_date) : null,
          expiry_date: item.expiry_date ? new Date(item.expiry_date) : null,
          status: 'ACTIVE'
        }
      });

      // 3. Create PurchaseItem
      await tx.purchaseItem.create({
        data: {
          purchase_id: purchase.id,
          product_id: item.product_id,
          batch_id: batch.id,
          quantity: item.quantity,
          purchase_price: item.purchase_price
        }
      });

      // 4. Create InventoryLog
      await tx.inventoryLog.create({
        data: {
          user_id: userId,
          product_id: item.product_id,
          batch_id: batch.id,
          type: 'PURCHASE',
          quantity_change: item.quantity,
          reference_id: purchase.id
        }
      });

      // 5. Update Product stock_total
      await tx.product.update({
        where: { id: item.product_id },
        data: { stock_total: { increment: item.quantity } }
      });
    }

    return purchase;
  });
};

const getAllPurchases = async (userId) => {
  return prisma.purchase.findMany({
    where: { user_id: userId },
    include: {
      supplier: { select: { name: true } },
      items: { include: { product: true, batch: true } }
    },
    orderBy: { created_at: 'desc' }
  });
};

module.exports = {
  createPurchase,
  getAllPurchases
};
