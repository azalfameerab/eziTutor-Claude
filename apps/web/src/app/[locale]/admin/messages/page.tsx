'use client';
import { useAdminMessages, useAdminMutation } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AdminList } from '@/components/admin-bits';
import { Button } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { Notice, useErrorText } from '@/components/states';
import { useDates } from '@/lib/use-date';

export default function AdminMessages() {
  const t = useTranslations('admin');
  const dates = useDates();
  const errorText = useErrorText();
  const [page, setPage] = useState(1);
  const messages = useAdminMessages(page);
  const update = useAdminMutation((api, v: { id: string; handled: boolean }) =>
    api.admin.updateMessage(v.id, v.handled),
  );
  return (
    <>
      <PageTitle>{t('navMessages')}</PageTitle>
      {update.isError && <Notice tone="bad">{errorText(update.error)}</Notice>}
      <AdminList query={messages} onPage={setPage}>
        {(m) => (
          <div className="space-y-2">
            <p className="font-bold">
              {m.name}{' '}
              <a href={`mailto:${m.email}`} className="font-normal text-cover underline">
                {m.email}
              </a>
            </p>
            <p className="max-w-prose whitespace-pre-line">{m.message}</p>
            <p className="text-sm text-ink-soft">
              {dates.date(m.createdAt)}
              {m.handled && `. ${t('handled')}`}
            </p>
            <Button
              look="plain"
              disabled={update.isPending}
              onClick={() => update.mutate({ id: m.id, handled: !m.handled })}
            >
              {t(m.handled ? 'markOpen' : 'markHandled')}
            </Button>
          </div>
        )}
      </AdminList>
    </>
  );
}
