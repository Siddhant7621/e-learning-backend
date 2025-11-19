import { z } from 'zod';

export const createCourseSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  price: z.number().min(0, 'Price cannot be negative'),
  discountPrice: z.number().min(0).optional(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL']),
  category: z.string().min(1, 'Category is required'),
  tags: z.array(z.string()).default([]),
});

export const updateCourseSchema = createCourseSchema.partial();

export const createLectureSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional(),
  duration: z.number().min(1, 'Duration must be at least 1 second'),
  position: z.number().min(0, 'Position cannot be negative'),
  isPreview: z.boolean().default(false),
});

export const updateLectureSchema = createLectureSchema.partial();