const { z } = require('zod');

const supplierSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(10, 'Valid phone number is required'),
  address: z.string().optional()
});

const purchaseItemSchema = z.object({
  product_id: z.number().int().positive('Invalid product ID'),
  quantity: z.number().int().positive('Quantity must be greater than 0'),
  purchase_price: z.number().min(0, 'Purchase price cannot be negative'),
  selling_price: z.number().min(0, 'Selling price cannot be negative'),
  batch_number: z.string().optional(),
  lot_number: z.string().optional(),
  manufacture_date: z.string().datetime().optional().nullable(),
  expiry_date: z.string().datetime().optional().nullable()
});

const purchaseSchema = z.object({
  supplier_id: z.number().int().positive('Supplier is required'),
  total_amount: z.number().min(0, 'Total amount cannot be negative'),
  items: z.array(purchaseItemSchema).min(1, 'At least one item is required')
});

const transactionItemSchema = z.object({
  product_id: z.number().int().positive('Invalid product ID'),
  quantity: z.number().int().positive('Quantity must be greater than 0')
});

const transactionSchema = z.object({
  customer_id: z.number().int().positive('Customer is required'),
  items: z.array(transactionItemSchema).min(1, 'At least one item is required'),
  paid_amount: z.number().min(0, 'Paid amount cannot be negative').optional(),
  payment_mode: z.enum(['CASH', 'UPI', 'OTHER']).optional()
});

module.exports = {
  supplierSchema,
  purchaseSchema,
  transactionSchema
};
