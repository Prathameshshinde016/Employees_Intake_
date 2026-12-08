import { z } from 'zod';

export const LanguageEnumSchema = z.enum([
  'en',
  'hi',
  'ta',
  'te',
  'bn',
  'mr',
  'gu',
  'kn',
]);

export const GenderEnumSchema = z.enum(['male', 'female', 'other']);

export const JobRoleEnumSchema = z.enum([
  'SECURITY_GUARD',
  'CLEANING_HOUSEKEEPING',
  'DRIVER',
  'WAREHOUSE_GENERAL_HELPER',
  'SANITARY_WORKER',
  'OTHER',
]);

export const CandidatePersonalSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').nullable().optional(),
  mobileNumber: z.string().regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit mobile number').optional().or(z.literal('')),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional(),
  gender: GenderEnumSchema.optional(),
});

export const CandidateAddressSchema = z.object({
  presentAddress: z.string().optional(),
  currentPincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits').optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  permanentAddress: z.string().optional(),
  permanentSameAsPresent: z.boolean().default(false),
});

export const CandidateDocumentReadinessSchema = z.object({
  hasPanCard: z.boolean().nullable().optional(),
  hasActiveBankAccount: z.boolean().nullable().optional(),
});

export const CandidateJobPreferencesSchema = z.object({
  jobRoles: z.array(JobRoleEnumSchema).min(1, 'Please select at least one job role'),
});
