'use client';
import { dashboardPath } from '@ezitutor/core';
import { useSession } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Link, usePathname } from '@/i18n/routing';
import { cx } from '@/lib/cx';
import { leave } from '@/lib/leave';
import { Button, ButtonLink } from './button';

export function Logo() {
  return <span className="text-2xl font-extrabold tracking-tight text-cover">eziTutor</span>;
}

export function Header() {
  const t = useTranslations();
  const { status, user, api } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const link =
    'flex min-h-11 items-center font-semibold hover:text-cover hover:underline underline-offset-8';
  return (
    <header className="border-b border-rule bg-page">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-2">
        <Link href="/" className="py-2" aria-label={t('common.appName')}>
          <Logo />
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen(!open)}
          className="min-h-11 rounded-md border border-ink/30 px-4 font-semibold md:hidden"
        >
          {open ? t('common.close') : t('nav.menu')}
        </button>
        <nav
          id="main-menu"
          aria-label={t('nav.main')}
          className={cx(
            'w-full gap-x-7 pb-3 md:flex md:w-auto md:items-center md:pb-0',
            open ? 'block' : 'hidden',
          )}
        >
          <Link href="/tutors" className={link}>
            {t('nav.findTutor')}
          </Link>
          <Link href="/about" className={link}>
            {t('nav.about')}
          </Link>
          <Link href="/contact" className={link}>
            {t('nav.contact')}
          </Link>
          <div className="mt-2 flex min-h-11 gap-3 md:mt-0 md:min-w-44 md:justify-end">
            {status === 'guest' && (
              <>
                <ButtonLink href="/login" look="plain">
                  {t('nav.login')}
                </ButtonLink>
                <ButtonLink href="/register">{t('nav.register')}</ButtonLink>
              </>
            )}
            {user && (
              <>
                <ButtonLink href={dashboardPath(user.role)}>{t('nav.dashboard')}</ButtonLink>
                <Button
                  look="plain"
                  onClick={() =>
                    void api.auth
                      .logout()
                      .catch(() => undefined)
                      .then(leave)
                  }
                >
                  {t('nav.logout')}
                </Button>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
