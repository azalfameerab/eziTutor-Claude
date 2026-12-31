import type { TutorCard } from '@ezitutor/contracts';
import type { MetadataRoute } from 'next';
import { listsApi, orElse } from '@/lib/api-server';
import { SITE_URL } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const tutors: TutorCard[] = [];
  // A sitemap may hold 50,000 links. Split it with generateSitemaps before that.
  for (let page = 1; page <= 200; page++) {
    const result = await listsApi.tutors.search({ page, pageSize: 50, sort: 'newest' });
    tutors.push(...result.items);
    if (page * 50 >= result.total) break;
  }
  const [cities, subjects] = await Promise.all([
    orElse(listsApi.catalog.cities(), []),
    orElse(listsApi.catalog.subjects(), []),
  ]);
  return [
    ...['', '/tutors', '/about', '/contact', '/privacy', '/terms'],
    ...subjects.map((s) => `/tutors?subject=${s.slug}`),
    ...cities.map((c) => `/tutors?city=${c.slug}`),
    ...tutors.map((t) => `/tutors/${t.slug}`),
  ].map((path) => ({ url: `${SITE_URL}${path}` }));
}
