import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { RequestForm } from '@/components/request-form';
import { getTutor } from '@/lib/api-server';

type Props = PageProps<'/[locale]/tutors/[slug]/request'>;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tutor = await getTutor((await params).slug);
  if (!tutor) notFound();
  const t = await getTranslations('request');
  return { title: t('title', { name: tutor.name }), robots: { index: false } };
}

export default async function RequestPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale as Locale);
  const tutor = await getTutor(slug);
  if (!tutor) notFound();
  const t = await getTranslations('request');
  return (
    <div className="wrap max-w-2xl! pt-8 md:pt-12">
      <h1 className="mb-6 text-3xl font-bold sm:text-4xl">{t('title', { name: tutor.name })}</h1>
      <RequestForm tutor={tutor} />
    </div>
  );
}
