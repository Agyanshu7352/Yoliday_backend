import { z } from 'zod';

// Auth validators
export const signupSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['user', 'host'], {
    errorMap: () => ({ message: 'Role must be either "user" or "host"' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// Experience validators
export const createExperienceSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().min(1, 'Description is required'),
  location: z.string().min(1, 'Location is required'),
  price: z.number().int().min(0, 'Price must be non-negative'),
  start_time: z.string().datetime('Invalid datetime format'),
});

// Booking validators
export const createBookingSchema = z.object({
  seats: z.number().int().min(1, 'Seats must be at least 1'),
});

// Query validators
export const listExperiencesSchema = z.object({
  location: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.string().transform(val => parseInt(val, 10)).pipe(z.number().int().min(1)).optional().default('1'),
  limit: z.string().transform(val => parseInt(val, 10)).pipe(z.number().int().min(1).max(100)).optional().default('10'),
  sort: z.enum(['asc', 'desc']).optional().default('asc'),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateExperienceInput = z.infer<typeof createExperienceSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListExperiencesQuery = z.infer<typeof listExperiencesSchema>;