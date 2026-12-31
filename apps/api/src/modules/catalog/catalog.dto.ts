import {
  adminCatalogItemSchema,
  areaSchema,
  areasQuerySchema,
  catalogItemSchema,
  createCatalogItemSchema,
  updateCatalogItemSchema,
} from '@ezitutor/contracts';
import { createZodDto } from 'nestjs-zod';

export class CatalogItemDto extends createZodDto(catalogItemSchema) {}
export class AreaDto extends createZodDto(areaSchema) {}
export class AreasQueryDto extends createZodDto(areasQuerySchema) {}
export class AdminCatalogItemDto extends createZodDto(adminCatalogItemSchema) {}
export class CreateCatalogItemDto extends createZodDto(createCatalogItemSchema) {}
export class UpdateCatalogItemDto extends createZodDto(updateCatalogItemSchema) {}
