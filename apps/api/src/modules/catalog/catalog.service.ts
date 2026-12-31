import { Injectable } from '@nestjs/common';
import type { AdminCatalogItem, CatalogType } from '@ezitutor/contracts';
import { slugify } from '@ezitutor/core';
import { AppError, invalidField, isUniqueViolation, notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { CreateCatalogItemDto, UpdateCatalogItemDto } from './catalog.dto.js';

export const catalogSelect = { id: true, slug: true, nameEn: true, nameUr: true } as const;
const order = [{ sortOrder: 'asc' as const }, { nameEn: 'asc' as const }];

/** The five lists share the same columns, so they share one small interface. */
interface ListTable {
  findMany(args: object): Promise<AdminCatalogItem[]>;
  create(args: object): Promise<AdminCatalogItem>;
  update(args: object): Promise<AdminCatalogItem>;
  delete(args: object): Promise<unknown>;
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  private table(type: CatalogType): ListTable {
    const tables = {
      cities: this.prisma.city,
      areas: this.prisma.area,
      subjects: this.prisma.subject,
      'class-levels': this.prisma.classLevel,
      languages: this.prisma.language,
    };
    return tables[type] as unknown as ListTable;
  }

  list(type: Exclude<CatalogType, 'areas'>) {
    return this.table(type).findMany({
      where: { isActive: true },
      orderBy: order,
      select: catalogSelect,
    });
  }

  areas(city?: string) {
    return this.prisma.area.findMany({
      where: { isActive: true, city: { isActive: true, ...(city && { slug: city }) } },
      orderBy: order,
      select: { ...catalogSelect, cityId: true },
    });
  }

  adminList(type: CatalogType) {
    return this.table(type).findMany({ orderBy: order });
  }

  async create(type: CatalogType, { cityId, ...dto }: CreateCatalogItemDto) {
    if (type === 'areas' && !cityId) throw invalidField('cityId', 'required');
    const slug = slugify(dto.nameEn);
    if (!slug) throw invalidField('nameEn', 'invalid');
    return this.guard(() =>
      this.table(type).create({ data: { ...dto, slug, ...(type === 'areas' && { cityId }) } }),
    );
  }

  /** The slug stays the same, so old links keep working. */
  update(type: CatalogType, id: string, dto: UpdateCatalogItemDto) {
    return this.guard(() => this.table(type).update({ where: { id }, data: dto }));
  }

  async remove(type: CatalogType, id: string) {
    await this.guard(() => this.table(type).delete({ where: { id } }));
  }

  private async guard<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (e) {
      if (isUniqueViolation(e)) throw invalidField('nameEn', 'duplicate');
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2025') throw notFound('Item');
        if (e.code === 'P2003')
          throw new AppError('IN_USE', 'This item is in use. Turn it off instead of deleting it.');
      }
      throw e;
    }
  }
}
