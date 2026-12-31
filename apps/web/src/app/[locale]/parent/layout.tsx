import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Dashboard } from '@/components/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('dashboard'), robots: { index: false } };
}
export default function Layout({ children }: LayoutProps<'/[locale]/parent'>) {
  return <Dashboard roles={['PARENT']}>{children}</Dashboard>;
}
