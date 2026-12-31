'use client';
import { useOwnProfile, useProfileMutation } from '@ezitutor/hooks';
import type { CompletionKey } from '@ezitutor/contracts';
import { useTranslations } from 'next-intl';
import { Button, ButtonLink } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { Notice, QueryView, useErrorText } from '@/components/states';
import { VerifiedBadge } from '@/components/tutor-bits';
import { Verify } from '@/components/verify';
import { Link } from '@/i18n/routing';

const WHERE: Partial<Record<CompletionKey, string>> = {
  documents: '/tutor/documents',
  phone: '/account',
};

export default function TutorHome() {
  const t = useTranslations('tutorDash');
  const profile = useOwnProfile();
  const submit = useProfileMutation((api, _: void) => api.tutor.submit());
  const errorText = useErrorText();
  return (
    <>
      <Verify what="phone" />
      <QueryView query={profile}>
        {(p) => {
          const { percent, canSubmit, items } = p.completion;
          const canSend = p.status === 'DRAFT' || p.status === 'REJECTED';
          const tone = p.status === 'APPROVED' ? 'good' : canSend ? 'warn' : 'info';
          return (
            <>
              <div className="flex flex-wrap items-center gap-4">
                <PageTitle>{t('title')}</PageTitle>
                {p.verified && <VerifiedBadge />}
              </div>
              <Notice tone={p.status === 'SUSPENDED' ? 'bad' : tone}>
                <p className="text-lg">{t(`status.${p.status}`)}</p>
                {p.pendingChanges && <p className="mt-1">{t('pendingChanges')}</p>}
                {p.rejectionReason && (
                  <p className="mt-1 font-semibold">{t('reason', { reason: p.rejectionReason })}</p>
                )}
              </Notice>
              <section>
                <div className="flex items-center gap-4">
                  <progress
                    value={percent}
                    max={100}
                    aria-label={t('completionLabel')}
                    className="h-3 w-full max-w-md appearance-none overflow-hidden rounded-full bg-rule [&::-moz-progress-bar]:bg-cover [&::-webkit-progress-bar]:bg-rule [&::-webkit-progress-value]:bg-cover"
                  />
                  <p className="font-bold whitespace-nowrap">{t('percent', { percent })}</p>
                </div>
                <ul className="mt-6 grid gap-x-12 border-t border-rule md:grid-cols-2">
                  {items.map((i) => (
                    <li
                      key={i.key}
                      className="flex min-h-12 items-center justify-between gap-4 border-b border-rule py-2"
                    >
                      <Link
                        href={WHERE[i.key] ?? '/tutor/profile'}
                        className="underline-offset-4 hover:underline"
                      >
                        {t(`items.${i.key}`)}
                      </Link>
                      <span
                        className={
                          i.done
                            ? 'font-semibold text-cover'
                            : i.required
                              ? 'font-semibold text-margin'
                              : 'text-ink-soft'
                        }
                      >
                        {i.done ? t('done') : i.required ? t('toDo') : t('recommended')}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
              {submit.isError && <Notice tone="bad">{errorText(submit.error)}</Notice>}
              <div className="flex flex-wrap gap-3">
                {canSend && (
                  <Button
                    disabled={!canSubmit}
                    busy={submit.isPending}
                    onClick={() => submit.mutate()}
                  >
                    {t('submit')}
                  </Button>
                )}
                {p.status === 'APPROVED' && (
                  <ButtonLink href={`/tutors/${p.slug}`}>{t('view')}</ButtonLink>
                )}
                <ButtonLink look="plain" href="/tutor/profile">
                  {t('navProfile')}
                </ButtonLink>
              </div>
            </>
          );
        }}
      </QueryView>
    </>
  );
}
