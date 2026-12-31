'use client';
import { createReportSchema, ReportReason } from '@ezitutor/contracts';
import { useApi, useForm, useSavedTutors, useSaveTutor, useSession } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { withNext } from '@/lib/next-path';
import { Button, ButtonLink } from './button';
import { Dialog } from './dialog';
import { RadioGroup, TextArea } from './fields';
import { Form } from './form';
import { Notice, useErrorText } from './states';

interface Props {
  tutorId: string;
  slug: string;
  name: string;
}

export function ProfileActions({ tutorId, slug, name }: Props) {
  const t = useTranslations('tutor');
  const { user } = useSession();
  const errorText = useErrorText();
  const saved = useSavedTutors(1, 50);
  const save = useSaveTutor();
  const [reporting, setReporting] = useState(false);
  const isSaved = saved.data?.items.some((i) => i.id === tutorId) ?? false;
  const here = `/tutors/${slug}`;

  return (
    <div className="mt-4 grid gap-3">
      <ButtonLink href={`${here}/request`}>{t('contact')}</ButtonLink>
      <p className="text-sm text-ink-soft">{t('contactHelp')}</p>
      {user?.role === 'PARENT' ? (
        <Button
          look="plain"
          aria-pressed={isSaved}
          busy={save.isPending}
          onClick={() => save.mutate({ tutorId, save: !isSaved })}
        >
          {isSaved ? t('savedTutor') : t('saveTutor')}
        </Button>
      ) : (
        !user && (
          <ButtonLink look="plain" href={withNext('/login', here)}>
            {t('saveTutor')}
          </ButtonLink>
        )
      )}
      {save.isError && <Notice tone="bad">{errorText(save.error)}</Notice>}
      {user?.role !== 'ADMIN' && (
        <Button look="quiet" className="text-margin!" onClick={() => setReporting(true)}>
          {t('report')}
        </Button>
      )}
      {reporting && (
        <ReportDialog {...{ tutorId, slug, name }} onClose={() => setReporting(false)} />
      )}
    </div>
  );
}

function ReportDialog({ tutorId, slug, name, onClose }: Props & { onClose: () => void }) {
  const t = useTranslations('report');
  const enums = useTranslations('enums.reportReason');
  const api = useApi();
  const { user } = useSession();
  const form = useForm({
    schema: createReportSchema,
    initial: { reason: '' as ReportReason | '', details: '' },
    onSubmit: (v) =>
      api.tutors.report(tutorId, { reason: v.reason as ReportReason, details: v.details }),
  });
  return (
    <Dialog title={t('title', { name })} onClose={onClose}>
      {!user ? (
        <ButtonLink href={withNext('/login', `/tutors/${slug}`)}>{t('login')}</ButtonLink>
      ) : form.done ? (
        <Notice tone="good">{t('done')}</Notice>
      ) : (
        <Form form={form} button={t('submit')}>
          <p className="text-ink-soft">{t('lead')}</p>
          <RadioGroup
            label={t('reason')}
            value={form.values.reason}
            onChange={(v) => form.set('reason', v)}
            options={ReportReason.options.map((r) => ({ value: r, label: enums(r) }))}
            error={form.errors.reason && 'required'}
          />
          <TextArea
            label={t('details')}
            optional
            maxLength={1000}
            rows={3}
            value={form.values.details}
            onChange={(v) => form.set('details', v)}
            error={form.errors.details}
          />
        </Form>
      )}
    </Dialog>
  );
}
