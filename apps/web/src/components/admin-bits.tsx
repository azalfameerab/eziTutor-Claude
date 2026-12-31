'use client';
import type { Paged } from '@ezitutor/contracts';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { Button } from './button';
import { Dialog } from './dialog';
import { TextArea, TextField } from './fields';
import { Pager } from './pager';
import { Empty, Notice, QueryView, useErrorText } from './states';

/** A paged admin list with loading, empty and error states. */
export function AdminList<T extends { id: string }>({
  query,
  onPage,
  children,
}: {
  query: Parameters<typeof QueryView<Paged<T>>>[0]['query'];
  onPage: (page: number) => void;
  children: (item: T) => ReactNode;
}) {
  const t = useTranslations('admin');
  return (
    <QueryView query={query} rows={5}>
      {(data) =>
        data.items.length === 0 ? (
          <Empty title={t('emptyTitle')} text={t('emptyText')} />
        ) : (
          <>
            <ul className="border-t border-rule">
              {data.items.map((item) => (
                <li key={item.id} className="border-b border-rule py-4">
                  {children(item)}
                </li>
              ))}
            </ul>
            <Pager info={data} onPage={onPage} />
          </>
        )
      }
    </QueryView>
  );
}

export function SearchBox({ onSearch }: { onSearch: (q: string) => void }) {
  const t = useTranslations('admin');
  const [q, setQ] = useState('');
  return (
    <form
      role="search"
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(q.trim());
      }}
    >
      <TextField label={t('searchPeople')} type="search" value={q} onChange={setQ} />
      <Button type="submit" look="plain">
        {t('search')}
      </Button>
    </form>
  );
}

/** Asks for a reason before an action that needs one. */
export function ReasonDialog({
  title,
  label,
  optional,
  onConfirm,
  onClose,
}: {
  title: string;
  label?: string;
  optional?: boolean;
  onConfirm: (reason: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const t = useTranslations('admin');
  const errorText = useErrorText();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [missing, setMissing] = useState(false);
  return (
    <Dialog title={title} onClose={onClose}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!optional && reason.trim().length < 5) return setMissing(true);
          setBusy(true);
          onConfirm(reason.trim()).then(onClose, (err: unknown) => {
            setError(err);
            setBusy(false);
          });
        }}
      >
        <TextArea
          label={label ?? t('reason')}
          optional={optional}
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(v) => {
            setReason(v);
            setMissing(false);
          }}
          error={missing ? 'required' : undefined}
        />
        {error !== null && <Notice tone="bad">{errorText(error)}</Notice>}
        <Button type="submit" busy={busy}>
          {t('confirm')}
        </Button>
      </form>
    </Dialog>
  );
}
