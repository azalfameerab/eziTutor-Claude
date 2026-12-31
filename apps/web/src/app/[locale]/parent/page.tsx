'use client';
import type { ParentRequest } from '@ezitutor/contracts';
import { useCancelRequest, useParentRequests, useSetSharing } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button, ButtonLink } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { Pager } from '@/components/pager';
import { PhoneLink, RequestCard } from '@/components/request-bits';
import { Empty, Notice, QueryView, useErrorText } from '@/components/states';
import { Verify } from '@/components/verify';
import { Link } from '@/i18n/routing';

export default function ParentHome() {
  const t = useTranslations('parent');
  const nav = useTranslations('nav');
  const [page, setPage] = useState(1);
  const requests = useParentRequests({ page });
  return (
    <>
      <Verify what="phone" />
      <div>
        <PageTitle>{t('title')}</PageTitle>
        <QueryView query={requests}>
          {(data) =>
            data.total === 0 ? (
              <div className="mt-6">
                <Empty title={t('emptyTitle')} text={t('emptyText')}>
                  <ButtonLink href="/tutors">{nav('findTutor')}</ButtonLink>
                </Empty>
              </div>
            ) : (
              <>
                <ul>
                  {data.items.map((r) => (
                    <Request key={r.id} request={r} />
                  ))}
                </ul>
                <Pager info={data} onPage={setPage} />
              </>
            )
          }
        </QueryView>
      </div>
    </>
  );
}

function Request({ request: r }: { request: ParentRequest }) {
  const t = useTranslations('parent');
  const errorText = useErrorText();
  const sharing = useSetSharing();
  const cancel = useCancelRequest();
  const error = sharing.error ?? cancel.error;
  const open = r.status === 'PENDING' || r.status === 'ACCEPTED';
  return (
    <RequestCard
      request={r}
      title={
        r.tutor.isPublic ? (
          <Link href={`/tutors/${r.tutor.slug}`} className="underline underline-offset-4">
            {r.tutor.name}
          </Link>
        ) : (
          r.tutor.name
        )
      }
    >
      {r.tutorPhone && <PhoneLink phone={r.tutorPhone} />}
      {r.status === 'PENDING' && <p>{t('phoneAfterAccept')}</p>}
      {open && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className={r.sharingNow ? 'font-semibold' : 'text-ink-soft'}>
            {r.sharingNow ? t('sharingNow') : t('notSharing')}
          </p>
          <Button
            look="plain"
            busy={sharing.isPending}
            onClick={() => sharing.mutate({ id: r.id, share: !r.sharingNow })}
          >
            {r.sharingNow ? t('hide') : t('share')}
          </Button>
          {r.status === 'PENDING' && (
            <Button look="danger" busy={cancel.isPending} onClick={() => cancel.mutate(r.id)}>
              {t('cancel')}
            </Button>
          )}
        </div>
      )}
      {error && <Notice tone="bad">{errorText(error)}</Notice>}
    </RequestCard>
  );
}
