import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export function Footer() {
  const t = useTranslations('nav');
  const links = [
    ['/tutors', t('findTutor')],
    ['/register?role=TUTOR', t('becomeTutor')],
    ['/about', t('about')],
    ['/contact', t('contact')],
    ['/privacy', t('privacy')],
    ['/terms', t('terms')],
  ] as const;
  return (
    <footer className="mt-20 bg-cover text-white">
      <div className="wrap flex flex-col gap-8 py-10 md:flex-row md:justify-between">
        <div>
          <p className="text-xl font-extrabold">eziTutor</p>
          <p className="mt-1 max-w-xs text-white/85">{t('footerNote')}</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-10 sm:grid-cols-3">
          {links.map(([href, label]) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-11 items-center underline-offset-4 hover:underline"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
