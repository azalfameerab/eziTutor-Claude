import { z } from 'zod';
import { idSchema } from './common.js';

export const CatalogType = z.enum(['cities', 'areas', 'subjects', 'class-levels', 'languages']);
export type CatalogType = z.infer<typeof CatalogType>;

export const catalogItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  nameEn: z.string(),
  nameUr: z.string().nullable(),
});
export type CatalogItem = z.infer<typeof catalogItemSchema>;

export const areaSchema = catalogItemSchema.extend({ cityId: z.string() });
export type Area = z.infer<typeof areaSchema>;

export const areasQuerySchema = z.object({ city: z.string().max(80).optional() });
export type AreasQuery = z.input<typeof areasQuerySchema>;

export const adminCatalogItemSchema = catalogItemSchema.extend({
  cityId: z.string().optional(),
  sortOrder: z.number(),
  isActive: z.boolean(),
});
export type AdminCatalogItem = z.infer<typeof adminCatalogItemSchema>;

export const createCatalogItemSchema = z.object({
  nameEn: z.string().trim().min(1, 'required').max(80),
  nameUr: z.string().trim().max(80).nullish(),
  /** Required for areas, ignored for the rest. */
  cityId: idSchema.optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});
export type CreateCatalogItemInput = z.input<typeof createCatalogItemSchema>;

export const updateCatalogItemSchema = createCatalogItemSchema
  .omit({ cityId: true })
  .extend({ isActive: z.boolean() })
  .partial();
export type UpdateCatalogItemInput = z.input<typeof updateCatalogItemSchema>;
