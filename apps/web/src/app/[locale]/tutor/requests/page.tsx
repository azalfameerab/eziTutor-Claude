'use client';
import type { TutorRequest } from '@ezitutor/contracts';
import { useAnswerRequest, useTutorRequests } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { Pager } from '@/components/pager';
import { PhoneLink, RequestCard } from '@/components/request-bits';
import { Empty, Notice, QueryView, useErrorText } from '@/components/states';
import { Verify } from '@/components/verify';

export default function TutorRequests() {
  const t = useTranslations('tutorDash');
  const [page, setPage] = useState(1);
  const requests = useTutorRequests({ page });
  return (
    <>
      <Verify what="phone" />
      <PageTitle>{t('requestsTitle')}</PageTitle>
      <QueryView query={requests}>
        {(data) =>
          data.total === 0 ? (
            <Empty title={t('requestsEmptyTitle')} text={t('requestsEmptyText')} />
          ) : (
            <>
              <ul className="border-t border-rule">
                {data.items.map((r) => (
                  <Request key={r.id} request={r} />
                ))}
              </ul>
              <Pager info={data} onPage={setPage} />
            </>
          )
        }
      </QueryView>
    </>
  );
}

function Request({ request: r }: { request: TutorRequest }) {
  const t = useTranslations('tutorDash');
  const answer = useAnswerRequest();
  const errorText = useErrorText();
  const contact = r.parentContact;
  return (
    <RequestCard request={r} forTutor title={t('from', { name: r.parentName })}>
      {contact && (
        <div>
          <p className="mb-2 font-semibold">{t('contactShown')}</p>
          <div className="flex flex-wrap items-center gap-4">
            {contact.phone && <PhoneLink phone={contact.phone} />}
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="text-cover underline underline-offset-4"
              >
                {contact.email}
              </a>
            )}
          </div>
        </div>
      )}
      {!contact && r.status === 'PENDING' && <p className="max-w-prose">{t('contactHidden')}</p>}
      {r.status === 'ACCEPTED' && <p>{t('acceptedNoContact')}</p>}
      {r.status === 'PENDING' && (
        <div className="flex flex-wrap gap-3">
          <Button busy={answer.isPending} onClick={() => answer.mutate({ id: r.id, accept: true })}>
            {t('accept')}
          </Button>
          <Button
            look="plain"
            disabled={answer.isPending}
            onClick={() => answer.mutate({ id: r.id, accept: false })}
          >
            {t('decline')}
          </Button>
        </div>
      )}
      {answer.isError && <Notice tone="bad">{errorText(answer.error)}</Notice>}
    </RequestCard>
  );
}
