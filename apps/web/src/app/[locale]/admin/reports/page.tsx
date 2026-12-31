'use client';
import { ReportStatus, type UpdateReportInput } from '@ezitutor/contracts';
import { useAdminMutation, useAdminReports } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AdminList, ReasonDialog } from '@/components/admin-bits';
import { Button, ButtonLink } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { SelectField } from '@/components/fields';
import { useDates } from '@/lib/use-date';

export default function AdminReports() {
  const t = useTranslations('admin');
  const enums = useTranslations('enums');
  const dates = useDates();
  const [status, setStatus] = useState<string>('OPEN');
  const [page, setPage] = useState(1);
  const [closing, setClosing] = useState<{
    id: string;
    status: UpdateReportInput['status'];
  } | null>(null);
  const reports = useAdminReports({ page, status: (status || undefined) as ReportStatus });
  const update = useAdminMutation((api, v: { id: string } & UpdateReportInput) =>
    api.admin.updateReport(v.id, { status: v.status, resolution: v.resolution }),
  );
  return (
    <>
      <PageTitle>{t('navReports')}</PageTitle>
      <SelectField
        className="w-56"
        label={t('show')}
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        empty={t('allStatuses')}
        options={ReportStatus.options.map((s) => ({ value: s, label: enums(`reportStatus.${s}`) }))}
      />
      <AdminList query={reports} onPage={setPage}>
        {(r) => (
          <div className="space-y-2">
            <p className="text-lg font-bold">
              {r.tutor.name}: {enums(`reportReason.${r.reason}`)}
            </p>
            {r.details && <p className="max-w-prose whitespace-pre-line">{r.details}</p>}
            <p className="text-sm text-ink-soft">
              {t('reportBy', { name: r.reporter.name, role: enums(`role.${r.reporter.role}`) })}.{' '}
              {dates.date(r.createdAt)}. {enums(`reportStatus.${r.status}`)}
              {r.resolution && `. ${r.resolution}`}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <ButtonLink look="plain" href={`/admin/tutors/${r.tutor.id}`}>
                {t('openTutor')}
              </ButtonLink>
              {r.status === 'OPEN' && (
                <>
                  <Button onClick={() => setClosing({ id: r.id, status: 'RESOLVED' })}>
                    {t('resolve')}
                  </Button>
                  <Button
                    look="plain"
                    onClick={() => setClosing({ id: r.id, status: 'DISMISSED' })}
                  >
                    {t('dismiss')}
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </AdminList>
      {closing && (
        <ReasonDialog
          title={t(closing.status === 'RESOLVED' ? 'resolve' : 'dismiss')}
          label={t('resolution')}
          optional
          onClose={() => setClosing(null)}
          onConfirm={(resolution) =>
            update.mutateAsync({ ...closing, resolution: resolution || undefined })
          }
        />
      )}
    </>
  );
}
