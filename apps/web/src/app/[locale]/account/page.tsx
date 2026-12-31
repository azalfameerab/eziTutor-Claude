import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AccountPage } from '@/components/account';
import { Dashboard } from '@/components/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('account');
  return { title: t('title'), robots: { index: false } };
}
export default function Page() {
  return (
    <Dashboard roles={['PARENT', 'TUTOR', 'ADMIN']}>
      <AccountPage />
    </Dashboard>
  );
}
