'use client';
import type { ParentRequest, RequestStatus, TutorRequest } from '@ezitutor/contracts';
import { catalogName } from '@ezitutor/core';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { useDates } from '@/lib/use-date';

const tones: Record<RequestStatus, string> = {
  PENDING: 'bg-pencil-tint',
  ACCEPTED: 'bg-cover-tint text-cover-dark',
  DECLINED: 'bg-margin-tint text-margin',
  CANCELLED: 'bg-desk text-ink-soft',
  EXPIRED: 'bg-desk text-ink-soft',
};

export function StatusTag({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cx('rounded-sm px-2.5 py-1 text-sm font-semibold whitespace-nowrap', className)}
    >
      {children}
    </span>
  );
}

/** The part of a request that both sides see. */
export function RequestCard({
  request,
  title,
  forTutor,
  children,
}: {
  request: ParentRequest | TutorRequest;
  title: ReactNode;
  forTutor?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations('parent');
  const enums = useTranslations('enums');
  const locale = useLocale();
  const dates = useDates();
  return (
    <li className="border-b border-rule py-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h2 className="text-xl font-bold">{title}</h2>
        <StatusTag className={tones[request.status]}>
          {enums(`requestStatus.${request.status}`)}
        </StatusTag>
      </div>
      <p className="mt-1">
        {catalogName(request.subject, locale)}, {catalogName(request.classLevel, locale)}.{' '}
        {enums(`${forTutor ? 'modeForTutor' : 'mode'}.${request.mode}`)}.
      </p>
      {request.demoRequested && (
        <p>
          {request.demoPreferredAt
            ? t('demoAt', { date: dates.dateTime(request.demoPreferredAt) })
            : t('demo')}
        </p>
      )}
      {request.message && (
        <p className="mt-3 max-w-prose border-s-2 border-margin ps-4 whitespace-pre-line">
          {request.message}
        </p>
      )}
      <p className="mt-2 text-sm text-ink-soft">
        {t('sentOn', { date: dates.date(request.createdAt) })}.{' '}
        {request.status === 'PENDING' && t('answerBy', { date: dates.date(request.expiresAt) })}
      </p>
      <div className="mt-4 space-y-4">{children}</div>
    </li>
  );
}

export function PhoneLink({ phone }: { phone: string }) {
  const t = useTranslations('parent');
  return (
    <a
      href={`tel:${phone}`}
      className="inline-flex min-h-11 items-center rounded-md bg-cover px-5 font-semibold text-white hover:bg-cover-dark"
    >
      <bdi dir="ltr">{t('call', { phone })}</bdi>
    </a>
  );
}
