import { z } from 'zod';

const imageSchema = z.object({
  image_url: z.string().url(),
  image_type: z.enum(['FRONT', 'BACK', 'SIDE', 'DETAIL', 'DAMAGE']).default('FRONT'),
  is_primary: z.boolean().default(false),
  display_order: z.number().int().min(0).default(0),
});

export const createProductSchema = z.object({
  category_id: z.string().min(1),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(3000),
  brand: z.string().trim().max(100).optional(),
  gender_style: z.enum(['MEN', 'WOMEN', 'UNISEX']).default('UNISEX'),
  size: z.string().trim().min(1).max(40),
  colour: z.string().trim().min(1).max(40),
  material: z.string().trim().max(80).optional(),
  occasion: z.array(z.string().trim()).default([]),
  condition: z.enum(['BRAND_NEW', 'LIKE_NEW', 'GENTLY_USED', 'USED', 'NEEDS_ATTENTION']),
  usage_count: z.number().int().min(0).default(0),
  condition_notes: z.string().trim().max(1000).optional(),
  rental_price_per_day: z.number().int().positive(),
  security_deposit: z.number().int().min(0).default(0),
  cleaning_fee: z.number().int().min(0).default(0),
  delivery_fee: z.number().int().min(0).default(0),
  late_fee_per_day: z.number().int().min(0).default(0),
  min_duration: z.number().int().min(1).default(1),
  max_duration: z.number().int().min(1).optional(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).optional(),
  public_location: z.string().trim().min(2).max(150),
  pickup_available: z.boolean().default(true),
  delivery_available: z.boolean().default(false),
  coordinates: z.tuple([z.number(), z.number()]).optional(),
  images: z.array(imageSchema).min(1).max(8),
  is_draft: z.boolean().default(false),
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  q: z.string().trim().optional(),
  category_id: z.string().optional(),
  category: z.string().trim().optional(),
  occasion: z.string().optional(),
  gender_style: z.enum(['MEN', 'WOMEN', 'UNISEX']).optional(),
  size: z.string().optional(),
  colour: z.string().optional(),
  brand: z.string().optional(),
  condition: z.enum(['BRAND_NEW', 'LIKE_NEW', 'GENTLY_USED', 'USED', 'NEEDS_ATTENTION']).optional(),
  city: z.string().optional(),
  min_price: z.coerce.number().int().min(0).optional(),
  max_price: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['recommended', 'price_asc', 'price_desc', 'newest', 'popular']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const updateAvailabilitySchema = z.object({
  blocked_dates: z.array(
    z.object({
      start_date: z.string(),
      end_date: z.string(),
      status: z.enum(['BLOCKED', 'MAINTENANCE']).default('BLOCKED'),
    })
  ),
});
