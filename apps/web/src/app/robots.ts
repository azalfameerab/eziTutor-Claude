import type { MetadataRoute } from 'next';
import { SITE_URL, TRIAL } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  if (TRIAL) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', disallow: ['/admin', '/tutor/', '/tutor$', '/parent', '/account'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
