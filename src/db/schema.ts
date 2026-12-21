import { z } from 'zod';

export const categorySchema = z.enum([
  'movie',
  'web_series',
  'documentary',
  'animated',
  'course',
  'certification',
  'book',
  'article',
  'technical_exploration',
  'personal_activity',
  'other',
]);

export const statusSchema = z.enum(['planned', 'in_progress', 'completed', 'dropped']);

export const collectionAccentSchema = z.enum(['olive', 'warm', 'slate', 'ochre', 'stone']);

export const archiveEntrySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1, 'Title is required').max(300),
  category: categorySchema,
  additionalCategories: z.array(categorySchema).optional(),
  status: statusSchema.default('planned'),
  platform: z.string().max(160).optional(),
  issuer: z.string().max(160).optional(),
  skills: z.array(z.string().max(80)).optional(),
  credentialId: z.string().max(160).optional(),
  credentialUrl: z.string().max(600).optional(),
  certificateFileName: z.string().max(260).optional(),
  certificateDataUrl: z.string().optional(),
  genre: z.string().max(120).optional(),
  releaseYear: z.number().int().min(1880).max(2100).optional(),
  rating: z.number().min(1).max(5).optional(),
  startDate: z.string().max(32).optional(),
  completionDate: z.string().max(32).optional(),
  description: z.string().max(4000).optional(),
  notes: z.string().max(12000).optional(),
  tags: z.array(z.string().max(60)).default([]),
  url: z.string().max(600).optional(),
  imageUrl: z.string().optional(),
  isDemo: z.boolean().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const journalEntrySchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  title: z.string().max(240).optional(),
  didToday: z.string().max(8000).optional(),
  explored: z.string().max(8000).optional(),
  learned: z.string().max(8000).optional(),
  tomorrow: z.string().max(8000).optional(),
  thoughts: z.string().max(8000).optional(),
  mood: z.string().max(60).optional(),
  tags: z.array(z.string().max(60)).default([]),
  isDemo: z.boolean().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const collectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Name is required').max(160),
  description: z.string().max(1000).optional(),
  entryIds: z.array(z.string()).default([]),
  accent: collectionAccentSchema.default('olive'),
  isDemo: z.boolean().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const backupSchema = z.object({
  app: z.literal('curio').optional(),
  version: z.number().optional(),
  exportedAt: z.string().optional(),
  entries: z.array(archiveEntrySchema).default([]),
  journal: z.array(journalEntrySchema).default([]),
  collections: z.array(collectionSchema).default([]),
});

export type ValidatedBackup = z.infer<typeof backupSchema>;
