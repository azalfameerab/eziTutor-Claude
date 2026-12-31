import { useTranslations } from 'next-intl';
import { ButtonLink } from '@/components/button';

export default function NotFound() {
  const t = useTranslations('notFound');
  return (
    <div className="wrap py-20">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <p className="mt-3 text-ink-soft">{t('text')}</p>
      <ButtonLink href="/tutors" className="mt-6">
        {t('button')}
      </ButtonLink>
    </div>
  );
}
