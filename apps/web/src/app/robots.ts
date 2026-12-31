import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', disallow: ['/admin', '/tutor/', '/tutor$', '/parent', '/account'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
