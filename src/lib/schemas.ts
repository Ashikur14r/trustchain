import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, 'Password is required').max(128),
});

export const twoFactorCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, 'Enter a 6-digit authenticator code or recovery code')
    .max(20),
});

export const accessoryInputSchema = z.object({
  name: z.string().trim().min(1).max(150),
  condition: z.string().trim().min(1).max(50).default('Good'),
});

export const createTransactionSchema = z.object({
  buyerEmail: z.string().trim().toLowerCase().email('Valid buyer email is required'),
  deviceType: z.enum([
    'Smartphone',
    'Laptop',
    'Tablet',
    'Smartwatch',
    'Camera',
    'Gaming Console',
    'Audio',
    'Other',
  ]),
  brand: z.string().trim().min(1, 'Brand is required').max(100),
  model: z.string().trim().min(1, 'Model is required').max(100),
  serialNumber: z.string().trim().max(100).optional().nullable(),
  imei: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .refine((v) => !v || /^[0-9A-Za-z\-\s]{8,25}$/.test(v), {
      message: 'IMEI must be 8–25 alphanumeric characters',
    }),
  agreedPrice: z.coerce.number().min(0, 'Price must be non-negative').max(1_000_000),
  conditionDescription: z.string().trim().min(5, 'Describe the device condition').max(3000),
  sellerNotes: z.string().trim().max(2000).optional().nullable(),
  accessories: z.array(accessoryInputSchema).max(20).optional().default([]),
});

export const confirmTransactionSchema = z.object({
  buyerNotes: z.string().trim().max(1000).optional().nullable(),
});

export const cancelTransactionSchema = z.object({
  cancelReason: z.string().trim().min(3, 'Please provide a cancellation reason').max(500),
});

export const openDisputeSchema = z.object({
  type: z.enum(['DISPUTED', 'TAMPERED']).default('DISPUTED'),
  reason: z.string().trim().min(10, 'Provide detailed dispute information (min 10 chars)').max(2000),
});

export const resolveDisputeSchema = z.object({
  resolutionNotes: z.string().trim().min(5, 'Provide resolution notes').max(2000),
  outcome: z.enum(['RESOLVED', 'DISMISSED']).default('RESOLVED'),
});

export const flagStolenSchema = z.object({
  reason: z.string().trim().min(10, 'Describe theft details / police report reference').max(2000),
});

export const clearStolenSchema = z.object({
  reason: z.string().trim().min(5, 'Provide recovery confirmation notes').max(1000),
});

export const revokeCertificateSchema = z.object({
  reason: z.string().trim().min(10, 'Provide a revocation reason').max(1000),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: registerSchema.shape.password,
});

export const ALLOWED_EVIDENCE_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

export const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_EVIDENCE_FILES = 6;
