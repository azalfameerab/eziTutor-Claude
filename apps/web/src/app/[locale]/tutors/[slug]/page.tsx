import { catalogName, formatMinute, groupByWeekday, weekdayName } from '@ezitutor/core';
import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ProfileActions } from '@/components/profile-actions';
import { Avatar, Fee, Rating, VerifiedBadge } from '@/components/tutor-bits';
import { getTutor } from '@/lib/api-server';
import { SITE_URL } from '@/lib/env';
import { pageMetadata } from '@/lib/metadata';

type Props = PageProps<'/[locale]/tutors/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: l, slug } = await params;
  const locale = l as Locale;
  const tutor = await getTutor(slug);
  if (!tutor) notFound();
  const t = await getTranslations({ locale, namespace: 'tutor' });
  const info = {
    name: tutor.name,
    subjects: tutor.offerings.map((o) => catalogName(o.subject, locale)).join(', '),
    city: catalogName(tutor.city, locale),
    area: catalogName(tutor.area, locale),
    experience: t('experience', { count: tutor.experienceYears }),
  };
  const meta = pageMetadata(
    locale,
    `/tutors/${slug}`,
    t('metaTitle', info),
    t('metaDescription', info),
  );
  return {
    ...meta,
    openGraph: { ...meta.openGraph, type: 'profile', images: tutor.photoUrl ?? undefined },
  };
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-rule py-7">
    <h2 className="mb-3 text-xl font-bold">{title}</h2>
    {children}
  </section>
);

export default async function TutorPage({ params }: Props) {
  const { locale: l, slug } = await params;
  const locale = l as Locale;
  setRequestLocale(locale);
  const [t, enums, tutor] = await Promise.all([
    getTranslations('tutor'),
    getTranslations('enums'),
    getTutor(slug),
  ]);
  if (!tutor) notFound();
  const place = `${catalogName(tutor.area, locale)}, ${catalogName(tutor.city, locale)}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    dateModified: tutor.updatedAt,
    mainEntity: {
      '@type': 'Person',
      name: tutor.name,
      url: `${SITE_URL}/tutors/${tutor.slug}`,
      description: tutor.intro,
      jobTitle: 'Tutor',
      ...(tutor.photoUrl && { image: tutor.photoUrl }),
      alumniOf: { '@type': 'EducationalOrganization', name: tutor.institution },
      knowsAbout: tutor.offerings.map((o) => o.subject.nameEn),
      knowsLanguage: tutor.languages.map((x) => x.nameEn),
      address: {
        '@type': 'PostalAddress',
        addressLocality: tutor.city.nameEn,
        addressCountry: 'PK',
      },
    },
  };

  return (
    <article className="wrap grid gap-x-14 pt-8 md:pt-12 lg:grid-cols-[1fr_20rem]">
      <script
        type="application/ld+json"
        // "<" is escaped so tutor text can never close the script tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <header className="flex gap-5 pb-8 sm:gap-7">
        <Avatar name={tutor.name} url={tutor.photoUrl} className="size-24 sm:size-36" />
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">{tutor.name}</h1>
          {tutor.verified && (
            <div className="mt-2">
              <VerifiedBadge />
            </div>
          )}
          <p className="mt-2 text-lg">
            {tutor.offerings.map((o) => catalogName(o.subject, locale)).join(', ')}
          </p>
          <p className="text-ink-soft">
            {place}. {enums(`gender.${tutor.gender}`)}.
          </p>
          <Rating avg={tutor.ratingAvg} count={tutor.ratingCount} />
        </div>
      </header>

      <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="rounded-md border border-rule bg-desk p-5 lg:sticky lg:top-6">
          <Fee min={tutor.feeMin} max={tutor.feeMax} />
          <ProfileActions tutorId={tutor.id} slug={tutor.slug} name={tutor.name} />
        </div>
      </aside>

      <div className="mt-8 lg:mt-0">
        <Section title={t('aboutTitle')}>
          <p className="max-w-prose text-lg whitespace-pre-line">{tutor.intro}</p>
        </Section>
        <Section title={t('teachesTitle')}>
          <dl className="grid gap-3">
            {tutor.offerings.map((o) => (
              <div key={o.subject.id} className="sm:grid sm:grid-cols-[11rem_1fr]">
                <dt className="font-semibold">{catalogName(o.subject, locale)}</dt>
                <dd>{o.classLevels.map((c) => catalogName(c, locale)).join(', ')}</dd>
              </div>
            ))}
          </dl>
        </Section>
        <Section title={t('educationTitle')}>
          <p>
            {enums(`qualification.${tutor.qualification}`)}, {tutor.institution}
          </p>
          <p>{t('experience', { count: tutor.experienceYears })}</p>
        </Section>
        <Section title={t('whereTitle')}>
          <p>{tutor.modes.map((m) => enums(`mode.${m}`)).join(', ')}</p>
        </Section>
        <Section title={t('timesTitle')}>
          <dl className="grid gap-2">
            {groupByWeekday(tutor.availability).map((d) => (
              <div key={d.weekday} className="grid grid-cols-[8rem_1fr] sm:grid-cols-[11rem_1fr]">
                <dt className="font-semibold">{weekdayName(d.weekday, locale)}</dt>
                <dd>
                  {d.slots
                    .map((s) =>
                      t('timeRange', {
                        start: formatMinute(s.startMinute, locale),
                        end: formatMinute(s.endMinute, locale),
                      }),
                    )
                    .join(', ')}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
        <Section title={t('languagesTitle')}>
          <p>{tutor.languages.map((x) => catalogName(x, locale)).join(', ')}</p>
        </Section>
      </div>
    </article>
  );
}
