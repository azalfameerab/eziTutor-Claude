'use client';
import { Role } from '@ezitutor/contracts';
import { useAdminMutation, useAdminUsers } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AdminList, SearchBox } from '@/components/admin-bits';
import { Button } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { SelectField } from '@/components/fields';
import { Notice, useErrorText } from '@/components/states';
import { useDates } from '@/lib/use-date';

export default function AdminUsers() {
  const t = useTranslations('admin');
  const enums = useTranslations('enums');
  const dates = useDates();
  const errorText = useErrorText();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const users = useAdminUsers({
    page,
    q: q || undefined,
    role: (role || undefined) as Role | undefined,
  });
  const update = useAdminMutation((api, v: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
    api.admin.updateUser(v.id, { status: v.status }),
  );
  return (
    <>
      <PageTitle>{t('navUsers')}</PageTitle>
      <div className="flex flex-wrap items-end gap-4">
        <SelectField
          className="w-48"
          label={t('show')}
          value={role}
          onChange={(v) => {
            setRole(v);
            setPage(1);
          }}
          empty={t('allStatuses')}
          options={Role.options.map((r) => ({ value: r, label: enums(`role.${r}`) }))}
        />
        <SearchBox
          onSearch={(v) => {
            setQ(v);
            setPage(1);
          }}
        />
      </div>
      {update.isError && <Notice tone="bad">{errorText(update.error)}</Notice>}
      <AdminList query={users} onPage={setPage}>
        {(u) => (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold">
                {u.name}{' '}
                <span className="font-normal text-ink-soft">({enums(`role.${u.role}`)})</span>
              </p>
              <p className="break-all">{[u.phone, u.email].filter(Boolean).join(', ')}</p>
              <p className="text-sm text-ink-soft">
                {t('joined', { date: dates.date(u.createdAt) })}. {enums(`userStatus.${u.status}`)}
              </p>
            </div>
            {u.role !== 'ADMIN' && (
              <Button
                look={u.status === 'ACTIVE' ? 'danger' : 'plain'}
                disabled={update.isPending}
                onClick={() =>
                  update.mutate({
                    id: u.id,
                    status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                  })
                }
              >
                {t(u.status === 'ACTIVE' ? 'suspendUser' : 'activateUser')}
              </Button>
            )}
          </div>
        )}
      </AdminList>
    </>
  );
}
