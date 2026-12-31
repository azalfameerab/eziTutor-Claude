import { catalogName } from '@ezitutor/core';
import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ButtonLink } from '@/components/button';
import { LabelSearch } from '@/components/label-search';
import { TutorList } from '@/components/tutor-bits';
import { Link } from '@/i18n/routing';
import { listsApi, orElse, publicApi } from '@/lib/api-server';
import { SITE_URL } from '@/lib/env';
import { pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'home' });
  return pageMetadata(locale, '/', t('title'), t('description'));
}

export default async function Home({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  const [t, subjects, classLevels, cities, tutors] = await Promise.all([
    getTranslations('home'),
    orElse(listsApi.catalog.subjects(), []),
    orElse(listsApi.catalog.classLevels(), []),
    orElse(listsApi.catalog.cities(), []),
    orElse(
      publicApi.tutors.search({ pageSize: 4 }).then((r) => r.items),
      [],
    ),
  ]);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'eziTutor',
    url: SITE_URL,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="bg-cover text-white">
        <div className="wrap grid items-center gap-10 py-12 md:grid-cols-[1fr_27rem] md:py-20">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">{t('title')}</h1>
            <p className="mt-5 max-w-md text-lg text-white/90 sm:text-xl">{t('lead')}</p>
          </div>
          <LabelSearch {...{ subjects, classLevels, cities }} />
        </div>
      </section>

      <section className="wrap py-14 md:py-20">
        <h2 className="text-3xl font-bold">{t('stepsTitle')}</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {([1, 2, 3] as const).map((n) => (
            <li key={n} className="border-s-2 border-margin ps-5">
              <h3 className="text-xl font-bold">
                {n}. {t(`step${n}Title`)}
              </h3>
              <p className="mt-2 text-ink-soft">{t(`step${n}`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {tutors.length > 0 && (
        <section className="wrap">
          <h2 className="mb-6 text-3xl font-bold">{t('tutorsTitle')}</h2>
          <TutorList tutors={tutors} />
          <ButtonLink href="/tutors" look="plain" className="mt-8">
            {t('allTutors')}
          </ButtonLink>
        </section>
      )}

      <section className="mt-16 bg-desk">
        <div className="wrap grid gap-8 py-14 md:grid-cols-2 md:py-20">
          <h2 className="text-3xl font-bold">{t('safetyTitle')}</h2>
          <ul className="border-t border-rule text-lg">
            {([1, 2, 3, 4] as const).map((n) => (
              <li key={n} className="border-b border-rule py-3">
                {t(`safety${n}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap grid gap-14 pt-14 md:grid-cols-2 md:pt-20">
        {subjects.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold">{t('subjectsTitle')}</h2>
            <ul className="mt-4 flex flex-wrap gap-x-5">
              {subjects.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/tutors?subject=${s.slug}`}
                    className="inline-flex min-h-11 items-center text-cover underline underline-offset-4 hover:text-cover-dark"
                  >
                    {catalogName(s, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h2 className="text-2xl font-bold">{t('teachTitle')}</h2>
          <p className="mt-3 max-w-prose text-lg text-ink-soft">{t('teach')}</p>
          <ButtonLink href="/register?role=TUTOR" className="mt-5">
            {t('teachButton')}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
