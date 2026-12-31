'use client';
import type { Role } from '@ezitutor/contracts';
import { dashboardPath } from '@ezitutor/core';
import { useSession } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useEffect, type ReactNode } from 'react';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { cx } from '@/lib/cx';
import { withNext } from '@/lib/next-path';
import { ButtonLink } from './button';
import { LoadingRows } from './states';

function useNav(role: Role): [string, string][] {
  const p = useTranslations('parent');
  const t = useTranslations('tutorDash');
  const a = useTranslations('admin');
  if (role === 'PARENT')
    return [
      ['/parent', p('navRequests')],
      ['/parent/saved', p('navSaved')],
      ['/account', p('navAccount')],
    ];
  if (role === 'TUTOR')
    return [
      ['/tutor', t('navHome')],
      ['/tutor/requests', t('navRequests')],
      ['/tutor/profile', t('navProfile')],
      ['/tutor/documents', t('navDocuments')],
      ['/account', t('navAccount')],
    ];
  return [
    ['/admin', a('navOverview')],
    ['/admin/tutors', a('navTutors')],
    ['/admin/reports', a('navReports')],
    ['/admin/users', a('navUsers')],
    ['/admin/lists', a('navLists')],
    ['/admin/messages', a('navMessages')],
    ['/admin/log', a('navLog')],
  ];
}

function Tabs({ role }: { role: Role }) {
  const t = useTranslations('dashboard');
  const pathname = usePathname();
  const nav = useNav(role);
  // The longest match wins, so /tutor/profile does not also mark /tutor.
  const active = nav
    .map(([href]) => href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
  return (
    <nav aria-label={t('navLabel')} className="border-b border-rule bg-desk">
      <ul className="wrap flex gap-6 overflow-x-auto">
        {nav.map(([href, label]) => (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={href === active ? 'page' : undefined}
              className={cx(
                'flex min-h-12 items-center border-b-4 font-semibold',
                href === active
                  ? 'border-cover text-cover'
                  : 'border-transparent text-ink-soft hover:text-ink',
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Shows the right dashboard menu and sends visitors to log in.
 * This is only for convenience: the API checks the role on every request.
 */
export function Dashboard({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const t = useTranslations('dashboard');
  const { status, user } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (status === 'guest') router.replace(withNext('/login', pathname));
  }, [status, router, pathname]);

  if (!user)
    return (
      <div className="wrap py-12">
        <LoadingRows />
      </div>
    );
  if (!roles.includes(user.role))
    return (
      <div className="wrap py-16">
        <p className="text-xl">{t('wrongRole')}</p>
        <ButtonLink href={dashboardPath(user.role)} className="mt-5">
          {t('goToMine')}
        </ButtonLink>
      </div>
    );
  return (
    <>
      <Tabs role={user.role} />
      <div className="wrap space-y-8 py-8 md:py-10">{children}</div>
    </>
  );
}

export const PageTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="text-3xl font-bold">{children}</h1>
);
