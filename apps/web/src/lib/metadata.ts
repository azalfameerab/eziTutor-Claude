import { locales } from '@ezitutor/i18n';
import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getPathname, routing } from '@/i18n/routing';

/** Title, description, canonical link and language links for a public page. */
export function pageMetadata(
  locale: Locale,
  path: string,
  title: string,
  description?: string,
): Metadata {
  const languages = Object.fromEntries(
    locales.map((l) => [l, getPathname({ locale: l, href: path })]),
  );
  return {
    title,
    description,
    alternates: {
      canonical: getPathname({ locale, href: path }),
      languages: { ...languages, 'x-default': languages[routing.defaultLocale]! },
    },
    openGraph: { title, description, siteName: 'eziTutor', type: 'website' },
  };
}
