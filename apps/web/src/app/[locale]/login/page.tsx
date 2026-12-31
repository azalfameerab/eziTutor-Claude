import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { LoginForm } from '@/components/auth-forms';
import { safeNext } from '@/lib/next-path';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth');
  return { title: t('loginTitle'), robots: { index: false } };
}
export default async function Page({ searchParams }: PageProps<'/[locale]/login'>) {
  return <LoginForm next={safeNext((await searchParams).next)} />;
}
