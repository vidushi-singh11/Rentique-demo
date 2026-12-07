import { z } from 'zod';

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(10).max(15).optional(),
  avatar_url: z.string().url().optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(80).optional(),
});

export const listerProfileSchema = z.object({
  lister_type: z.enum(['INDIVIDUAL', 'BUSINESS']),
  business_name: z.string().trim().max(150).optional(),
  business_description: z.string().trim().max(1000).optional(),
  gstin: z.string().trim().max(20).optional(),
  public_location: z.string().trim().min(2).max(150),
  contact_visibility: z.enum(['PLATFORM_ONLY', 'WHATSAPP', 'PHONE', 'ALL']).default('PLATFORM_ONLY'),
  coordinates: z.tuple([z.number(), z.number()]).optional(),
});

export const presignUploadSchema = z.object({
  folder: z.enum(['product-images', 'profile-images', 'verification-documents', 'condition-reports']),
  content_type: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  file_name: z.string().trim().min(1).max(150),
});

export const createReviewSchema = z.object({
  rental_id: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1500).optional(),
});

export const submitVerificationSchema = z.object({
  verification_type: z.enum(['INDIVIDUAL', 'BUSINESS']),
  document_key: z.string().min(1),
  business_name: z.string().trim().max(150).optional(),
  gstin: z.string().trim().max(20).optional(),
});

export const moderateProductSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'INACTIVE']),
  rejection_reason: z.string().trim().max(500).optional(),
});

export const moderateVerificationSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  rejection_reason: z.string().trim().max(500).optional(),
});
