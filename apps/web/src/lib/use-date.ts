import { useFormatter } from 'next-intl';

/** Dates in Pakistan time, so the server and every browser show the same text. */
export function useDates() {
  const format = useFormatter();
  return {
    date: (iso: string) =>
      format.dateTime(new Date(iso), { day: 'numeric', month: 'long', year: 'numeric' }),
    dateTime: (iso: string) =>
      format.dateTime(new Date(iso), {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        hour: 'numeric',
        minute: '2-digit',
      }),
  };
}
