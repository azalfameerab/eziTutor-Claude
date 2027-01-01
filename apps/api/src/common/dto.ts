import { applyDecorators, HttpCode } from '@nestjs/common';
import { okSchema, type Paged } from '@ezitutor/contracts';
import { createZodDto } from '@ezitutor/nest-addons';

export class OkDto extends createZodDto(okSchema) {}
export const OK = { ok: true } as const;

/** For POST actions that do not create anything. */
export const Action = () => applyDecorators(HttpCode(200));

export const iso = (d: Date) => d.toISOString();
export const isoOrNull = (d: Date | null) => d?.toISOString() ?? null;

export async function paginate<T, R>(
  q: { page: number; pageSize: number },
  count: () => Promise<number>,
  find: (page: { skip: number; take: number }) => Promise<T[]>,
  map: (row: T) => R | Promise<R>,
): Promise<Paged<R>> {
  const [total, rows] = await Promise.all([
    count(),
    find({ skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
  ]);
  const items = await Promise.all(rows.map(map));
  return { items, page: q.page, pageSize: q.pageSize, total };
}
