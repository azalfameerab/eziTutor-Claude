import type { AppLocale, Messages } from '@ezitutor/i18n';

/** Makes TypeScript check every translation key. */
declare module 'next-intl' {
  interface AppConfig {
    Locale: AppLocale;
    Messages: Messages;
  }
}
