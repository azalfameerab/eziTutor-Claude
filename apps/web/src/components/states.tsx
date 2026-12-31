'use client';
import { ApiError } from '@ezitutor/api-client';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Button } from './button';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse rounded-sm bg-rule/60', className)} />;
}

export function LoadingRows({ rows = 3 }: { rows?: number }) {
  const t = useTranslations('common');
  return (
    <div role="status" className="space-y-6 py-4">
      <span className="sr-only">{t('loading')}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="border-y border-rule py-12">
      <p className="text-xl font-semibold">{title}</p>
      {text && <p className="mt-2 max-w-prose text-ink-soft">{text}</p>}
      {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

export function useErrorText() {
  const t = useTranslations('errors');
  return (error: unknown) => t(error instanceof ApiError ? error.code : 'INTERNAL');
}

export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('common');
  const text = useErrorText();
  return (
    <div role="alert" className="border-y border-rule py-10">
      <p className="font-semibold">{text(error)}</p>
      <Button look="plain" className="mt-4" onClick={retry}>
        {t('retry')}
      </Button>
    </div>
  );
}

const tones = {
  info: 'border-rule bg-desk',
  good: 'border-cover bg-cover-tint',
  warn: 'border-pencil bg-pencil-tint',
  bad: 'border-margin bg-margin-tint',
};
export function Notice({
  tone = 'info',
  children,
  className,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'bad' ? 'alert' : 'status'}
      className={cx('rounded-sm border-s-4 px-4 py-3', tones[tone], className)}
    >
      {children}
    </div>
  );
}

interface QueryLike<T> {
  data: T | undefined;
  error: unknown;
  isPending: boolean;
  refetch: () => unknown;
}
/** Shows loading, then an error with a retry button, or the content. */
export function QueryView<T>({
  query,
  children,
  rows,
}: {
  query: QueryLike<T>;
  children: (data: T) => ReactNode;
  rows?: number;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isPending) return <LoadingRows rows={rows} />;
  return <LoadError error={query.error} retry={() => void query.refetch()} />;
}
