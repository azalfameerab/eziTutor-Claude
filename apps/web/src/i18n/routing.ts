import { defaultLocale, locales } from '@ezitutor/i18n';
import { createNavigation } from 'next-intl/navigation';
import { defineRouting } from 'next-intl/routing';

/** English lives at /tutors. Urdu will live at /ur/tutors. */
export const routing = defineRouting({ locales, defaultLocale, localePrefix: 'as-needed' });
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
