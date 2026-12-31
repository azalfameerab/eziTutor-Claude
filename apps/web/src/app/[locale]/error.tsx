'use client';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/button';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations();
  return (
    <div role="alert" className="wrap py-20">
      <h1 className="text-3xl font-bold">{t('error.title')}</h1>
      <p className="mt-3 text-ink-soft">{t('errors.INTERNAL')}</p>
      <Button className="mt-6" onClick={reset}>
        {t('common.retry')}
      </Button>
    </div>
  );
}
