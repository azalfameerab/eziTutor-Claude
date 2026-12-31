import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import '../globals.css';
import { colors } from '@ezitutor/design-tokens';
import { direction } from '@ezitutor/i18n';
import type { Metadata, Viewport } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Footer } from '@/components/footer';
import { Header } from '@/components/header';
import { Providers } from '@/components/providers';
import { routing } from '@/i18n/routing';
import { SITE_URL, TRIAL } from '@/lib/env';

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: colors.cover };
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'eziTutor', template: '%s | eziTutor' },
};

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('common');
  return (
    <html lang={locale} dir={direction(locale)}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <Providers>
            <a
              href="#content"
              className="sr-only z-10 bg-pencil p-3 font-semibold focus:not-sr-only focus:absolute"
            >
              {t('skipToContent')}
            </a>
            {TRIAL && <p className="bg-pencil px-4 py-2 text-center font-semibold">{t('trial')}</p>}
            <Header />
            <main id="content" className="flex-1">
              {children}
            </main>
            <Footer />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
