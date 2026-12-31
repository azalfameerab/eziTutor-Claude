'use client';
import { useAuditLogs } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AdminList } from '@/components/admin-bits';
import { PageTitle } from '@/components/dashboard';
import { useDates } from '@/lib/use-date';

export default function AuditLog() {
  const t = useTranslations('admin');
  const dates = useDates();
  const [page, setPage] = useState(1);
  const logs = useAuditLogs(page);
  return (
    <>
      <PageTitle>{t('navLog')}</PageTitle>
      <AdminList query={logs} onPage={setPage}>
        {(l) => (
          <div className="flex flex-wrap justify-between gap-x-6">
            <p>
              <span className="font-bold">{l.actorName}</span> {l.action}{' '}
              <span className="text-sm break-all text-ink-soft">
                {l.targetId}
                {l.details ? ` ${JSON.stringify(l.details)}` : ''}
              </span>
            </p>
            <p className="text-ink-soft">{dates.dateTime(l.createdAt)}</p>
          </div>
        )}
      </AdminList>
    </>
  );
}
