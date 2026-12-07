import { z } from 'zod';

export const estimateRentalSchema = z.object({
  product_id: z.string().min(1),
  start_date: z.string(),
  end_date: z.string(),
  delivery_option: z.enum(['PICKUP', 'DELIVERY']).default('PICKUP'),
});

export const createRentalSchema = z.object({
  product_id: z.string().min(1),
  start_date: z.string(),
  end_date: z.string(),
  delivery_option: z.enum(['PICKUP', 'DELIVERY']).default('PICKUP'),
  renter_note: z.string().trim().max(1000).optional(),
});

export const updateRentalStatusSchema = z.object({
  status: z.enum([
    'ACCEPTED',
    'REJECTED',
    'AWAITING_PAYMENT',
    'CONFIRMED',
    'READY_FOR_PICKUP',
    'IN_RENTAL',
    'RETURN_PENDING',
    'COMPLETED',
    'DISPUTED',
  ]),
});

export const cancelRentalSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const createInquirySchema = z.object({
  product_id: z.string().min(1),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  delivery_option: z.enum(['PICKUP', 'DELIVERY']).default('PICKUP'),
  message: z.string().trim().min(5).max(1500),
});
