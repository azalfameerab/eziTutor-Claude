'use client';
import { useAdminStats } from '@ezitutor/hooks';
import { useLocale, useTranslations } from 'next-intl';
import { formatNumber } from '@ezitutor/core';
import { PageTitle } from '@/components/dashboard';
import { QueryView } from '@/components/states';
import { Link } from '@/i18n/routing';

const WORK = [
  ['tutorsWaiting', '/admin/tutors'],
  ['documentsWaiting', '/admin/tutors'],
  ['reportsOpen', '/admin/reports'],
  ['messagesOpen', '/admin/messages'],
] as const;
const NUMBERS = ['tutorsLive', 'parents', 'requests', 'requestsAccepted'] as const;

export default function AdminHome() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const stats = useAdminStats();
  return (
    <>
      <PageTitle>{t('navOverview')}</PageTitle>
      <QueryView query={stats}>
        {(s) => {
          const waiting = WORK.filter(([key]) => s[key] > 0);
          return (
            <div className="grid gap-12 md:grid-cols-2">
              <section>
                <h2 className="mb-3 text-xl font-bold">{t('needsWork')}</h2>
                <ul className="border-t border-rule">
                  {waiting.map(([key, href]) => (
                    <li key={key} className="border-b border-rule">
                      <Link
                        href={href}
                        className="flex min-h-14 items-center justify-between gap-4 font-semibold hover:bg-desk"
                      >
                        <span className="underline underline-offset-4">{t(`stats.${key}`)}</span>
                        <span className="min-w-10 rounded-sm bg-pencil px-2 py-1 text-center">
                          {formatNumber(s[key], locale)}
                        </span>
                      </Link>
                    </li>
                  ))}
                  {!waiting.length && <li className="py-4 text-ink-soft">{t('nothing')}</li>}
                </ul>
              </section>
              <section>
                <h2 className="mb-3 text-xl font-bold">{t('numbers')}</h2>
                <dl className="border-t border-rule">
                  {NUMBERS.map((key) => (
                    <div
                      key={key}
                      className="flex min-h-14 items-center justify-between border-b border-rule"
                    >
                      <dt>{t(`stats.${key}`)}</dt>
                      <dd className="font-bold">{formatNumber(s[key], locale)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
