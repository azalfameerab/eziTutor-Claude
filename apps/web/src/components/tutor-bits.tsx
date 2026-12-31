import type { TutorCard } from '@ezitutor/contracts';
import { catalogName, formatNumber, initials } from '@ezitutor/core';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { cx } from '@/lib/cx';

export function Avatar({
  name,
  url,
  className,
}: {
  name: string;
  url: string | null;
  className?: string;
}) {
  const shape = cx('shrink-0 rounded-md object-cover', className);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- photos are already small WebP files
    <img src={url} alt="" width={640} height={640} loading="lazy" className={shape} />
  ) : (
    <span
      aria-hidden
      className={cx(shape, 'grid place-items-center bg-cover-tint text-2xl font-bold text-cover')}
    >
      {initials(name)}
    </span>
  );
}

/** Looks like the tick a teacher puts on checked work. */
export function VerifiedBadge() {
  const t = useTranslations('tutor');
  return (
    <span
      title={t('verifiedHelp')}
      className="inline-flex items-center gap-1 text-sm font-semibold whitespace-nowrap text-cover"
    >
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path
          d="m5.5 10.5 3 3 6-7"
          fill="none"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {t('verified')}
    </span>
  );
}

export function Fee({ min, max }: { min: number; max: number }) {
  const t = useTranslations('tutor');
  const locale = useLocale();
  const values = { min: formatNumber(min, locale), max: formatNumber(max, locale) };
  return (
    <p>
      <span className="text-lg font-bold whitespace-nowrap">
        {min === max ? t('feeOne', values) : t('feeRange', values)}
      </span>{' '}
      <span className="text-ink-soft">{t('perMonth')}</span>
    </p>
  );
}

export function Rating({ avg, count }: { avg: number | null; count: number }) {
  const t = useTranslations('tutor');
  return (
    <p className="text-ink-soft">
      {avg === null || count === 0
        ? t('noReviews')
        : t('rating', { rating: avg.toFixed(1), count })}
    </p>
  );
}

export function TutorRow({ tutor }: { tutor: TutorCard }) {
  const t = useTranslations();
  const locale = useLocale();
  const subjects = tutor.offerings.map((o) => catalogName(o.subject, locale)).join(', ');
  return (
    <li className="relative grid grid-cols-[4.5rem_1fr] gap-x-4 gap-y-3 border-b border-rule py-6 hover:bg-desk sm:grid-cols-[6rem_1fr_15rem] sm:gap-x-6 sm:px-3">
      <Avatar name={tutor.name} url={tutor.photoUrl} className="size-18 sm:size-24" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-xl font-bold">
            <Link href={`/tutors/${tutor.slug}`} className="after:absolute after:inset-0">
              {tutor.name}
            </Link>
          </h3>
          {tutor.verified && <VerifiedBadge />}
        </div>
        <p className="mt-1 text-lg">{subjects}</p>
        <p className="mt-1 text-ink-soft">
          {t(`enums.qualification.${tutor.qualification}`)}, {tutor.institution}
        </p>
        <p className="text-ink-soft">
          {catalogName(tutor.area, locale)}, {catalogName(tutor.city, locale)}
        </p>
      </div>
      <div className="col-span-2 sm:col-span-1">
        <Fee min={tutor.feeMin} max={tutor.feeMax} />
        <p className="text-ink-soft">{t('tutor.experience', { count: tutor.experienceYears })}</p>
        <p className="text-ink-soft">{tutor.modes.map((m) => t(`enums.mode.${m}`)).join(', ')}</p>
        {tutor.ratingCount > 0 && <Rating avg={tutor.ratingAvg} count={tutor.ratingCount} />}
      </div>
    </li>
  );
}

export function TutorList({ tutors }: { tutors: TutorCard[] }) {
  return (
    <ul className="border-t border-rule">
      {tutors.map((tutor) => (
        <TutorRow key={tutor.id} tutor={tutor} />
      ))}
    </ul>
  );
}
