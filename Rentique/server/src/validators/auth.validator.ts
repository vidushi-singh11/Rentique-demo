import { z } from 'zod';

export const registerSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().min(10).max(15).optional(),
  password: z.string().min(8).max(128),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  account_type: z.enum(['USER', 'INDIVIDUAL_LISTER', 'BUSINESS_LISTER']).default('USER'),
  business_name: z.string().trim().max(150).optional(),
  public_location: z.string().trim().max(150).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16),
  password: z.string().min(8).max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(16),
});

export const sendOtpSchema = z.object({
  phone: z.string().trim().min(10).max(15),
});

export const verifyOtpSchema = z.object({
  phone: z.string().trim().min(10).max(15),
  otp: z.string().trim().length(6),
});
