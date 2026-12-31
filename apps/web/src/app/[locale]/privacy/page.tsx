import { getMessages } from '@ezitutor/i18n';
import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ProsePage } from '@/components/prose-page';
import { Notice } from '@/components/states';
import { pageMetadata } from '@/lib/metadata';

type Props = PageProps<'/[locale]/privacy'>;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'privacy' });
  return pageMetadata(locale, '/privacy', t('title'), t('description'));
}

export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  const { title, draft, sections } = getMessages(locale).privacy;
  return (
    <ProsePage title={title}>
      <Notice tone="warn">{draft}</Notice>
      {Object.entries(sections).map(([key, section]) => (
        <section key={key} className="space-y-2">
          <h2>{section.title}</h2>
          <p>{section.body}</p>
        </section>
      ))}
    </ProsePage>
  );
}
