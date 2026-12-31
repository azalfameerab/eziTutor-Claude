'use client';
import { ProfileStatus } from '@ezitutor/contracts';
import { useAdminTutors } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AdminList, SearchBox } from '@/components/admin-bits';
import { PageTitle } from '@/components/dashboard';
import { SelectField } from '@/components/fields';
import { VerifiedBadge } from '@/components/tutor-bits';
import { Link } from '@/i18n/routing';
import { useDates } from '@/lib/use-date';

export default function AdminTutors() {
  const t = useTranslations('admin');
  const enums = useTranslations('enums.profileStatus');
  const dates = useDates();
  const [show, setShow] = useState<string>('waiting');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const tutors = useAdminTutors({
    page,
    q: q || undefined,
    ...(show === 'waiting'
      ? { waiting: 'true' as const }
      : { status: (show || undefined) as ProfileStatus | undefined }),
  });
  return (
    <>
      <PageTitle>{t('navTutors')}</PageTitle>
      <div className="flex flex-wrap items-end gap-4">
        <SelectField
          className="w-56"
          label={t('show')}
          value={show}
          onChange={(v) => {
            setShow(v);
            setPage(1);
          }}
          empty={t('allTutors')}
          options={[
            { value: 'waiting', label: t('waiting') },
            ...ProfileStatus.options.map((s) => ({ value: s, label: enums(s) })),
          ]}
        />
        <SearchBox
          onSearch={(v) => {
            setQ(v);
            setPage(1);
          }}
        />
      </div>
      <AdminList query={tutors} onPage={setPage}>
        {(row) => (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            <div>
              <Link
                href={`/admin/tutors/${row.id}`}
                className="text-lg font-bold underline underline-offset-4"
              >
                {row.name}
              </Link>
              <p className="text-ink-soft">
                {[row.city, row.submittedAt && t('sentOn', { date: dates.date(row.submittedAt) })]
                  .filter(Boolean)
                  .join('. ')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
              {row.verified && <VerifiedBadge />}
              {row.hasPendingChanges && <span>{t('changed')}</span>}
              {row.documentsWaiting > 0 && (
                <span>{t('docsWaiting', { count: row.documentsWaiting })}</span>
              )}
              <span className="rounded-sm bg-desk px-2.5 py-1">{enums(row.status)}</span>
            </div>
          </div>
        )}
      </AdminList>
    </>
  );
}
