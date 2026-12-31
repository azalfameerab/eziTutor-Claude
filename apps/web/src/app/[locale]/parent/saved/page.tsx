'use client';
import { useSavedTutors } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ButtonLink } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { Pager } from '@/components/pager';
import { Empty, QueryView } from '@/components/states';
import { TutorList } from '@/components/tutor-bits';

export default function Saved() {
  const t = useTranslations('parent');
  const nav = useTranslations('nav');
  const [page, setPage] = useState(1);
  const saved = useSavedTutors(page);
  return (
    <>
      <PageTitle>{t('savedTitle')}</PageTitle>
      <QueryView query={saved}>
        {(data) =>
          data.total === 0 ? (
            <Empty title={t('savedEmptyTitle')} text={t('savedEmptyText')}>
              <ButtonLink href="/tutors">{nav('findTutor')}</ButtonLink>
            </Empty>
          ) : (
            <>
              <TutorList tutors={data.items} />
              <Pager info={data} onPage={setPage} />
            </>
          )
        }
      </QueryView>
    </>
  );
}
