import type { AvailabilitySlot, CatalogItem, Locale } from '@ezitutor/contracts';

export function catalogName(item: Pick<CatalogItem, 'nameEn' | 'nameUr'>, locale: string): string {
  return (locale === ('ur' satisfies Locale) && item.nameUr) || item.nameEn;
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === 'ur' ? 'ur-PK' : 'en-PK').format(value);
}

/** 990 -> "4:30 PM" */
export function formatMinute(minute: number, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'ur' ? 'ur-PK' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2024, 0, 1, 0, minute)));
}

/** 0 = Monday */
export function weekdayName(weekday: number, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'ur' ? 'ur-PK' : 'en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2024, 0, 1 + weekday)));
}

export function groupByWeekday(slots: AvailabilitySlot[]) {
  return Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    slots: slots.filter((s) => s.weekday === weekday).sort((a, b) => a.startMinute - b.startMinute),
  })).filter((d) => d.slots.length > 0);
}

/** "16:30" -> 990. Empty or bad input gives null. */
export function timeToMinute(time: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function minuteToTime(minute: number): string {
  const m = Math.min(minute, 1439);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (
    (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')
  ).toUpperCase();
}

/** Turns "/" or non-latin names into something safe for a URL. */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
