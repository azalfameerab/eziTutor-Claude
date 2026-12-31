import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { RegisterForm } from '@/components/auth-forms';
import { pageMetadata } from '@/lib/metadata';
import { safeNext } from '@/lib/next-path';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/register'>): Promise<Metadata> {
  const t = await getTranslations('auth');
  return pageMetadata((await params).locale as Locale, '/register', t('registerTitle'));
}
export default async function Page({ searchParams }: PageProps<'/[locale]/register'>) {
  const { next, role } = await searchParams;
  return <RegisterForm next={safeNext(next)} initialRole={role === 'TUTOR' ? 'TUTOR' : 'PARENT'} />;
}
