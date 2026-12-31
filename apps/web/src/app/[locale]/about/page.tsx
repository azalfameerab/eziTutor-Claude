import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ProsePage } from '@/components/prose-page';
import { pageMetadata } from '@/lib/metadata';

type Props = PageProps<'/[locale]/about'>;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'about' });
  return pageMetadata(locale, '/about', t('title'), t('description'));
}

export default async function About({ params }: Props) {
  setRequestLocale((await params).locale as Locale);
  const t = await getTranslations('about');
  return (
    <ProsePage title={t('title')}>
      <p>{t('p1')}</p>
      <p>{t('p2')}</p>
      <h2>{t('checksTitle')}</h2>
      <p>{t('checks')}</p>
      <h2>{t('tipsTitle')}</h2>
      <ul className="border-t border-rule">
        {([1, 2, 3, 4] as const).map((n) => (
          <li key={n} className="border-b border-rule py-3">
            {t(`tip${n}`)}
          </li>
        ))}
      </ul>
    </ProsePage>
  );
}
