import en from './messages/en.json' with { type: 'json' };

/**
 * To add Urdu: 1) copy messages/en.json to ur.json and translate the values,
 * 2) import it below, 3) add 'ur' to locales. Pages turn right-to-left by themselves.
 */
export const locales = ['en'] as const;
export type AppLocale = (typeof locales)[number];
export const defaultLocale: AppLocale = 'en';

export type Messages = typeof en;
const all: Record<AppLocale, Messages> = { en };
export const getMessages = (locale: string): Messages => all[locale as AppLocale] ?? en;

const RTL = ['ur'];
export const direction = (locale: string): 'ltr' | 'rtl' => (RTL.includes(locale) ? 'rtl' : 'ltr');
