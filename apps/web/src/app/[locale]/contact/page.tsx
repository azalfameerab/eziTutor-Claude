import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ContactForm } from '@/components/contact-form';
import { ProsePage } from '@/components/prose-page';
import { pageMetadata } from '@/lib/metadata';

type Props = PageProps<'/[locale]/contact'>;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'contact' });
  return pageMetadata(locale, '/contact', t('title'), t('description'));
}

export default async function Contact({ params }: Props) {
  setRequestLocale((await params).locale as Locale);
  const t = await getTranslations('contact');
  return (
    <ProsePage title={t('title')}>
      <p>{t('lead')}</p>
      <ContactForm />
    </ProsePage>
  );
}
