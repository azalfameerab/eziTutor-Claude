'use client';
import {
  createContactRequestSchema,
  type CreateContactRequestInput,
  type PublicTutor,
  type TeachingMode,
} from '@ezitutor/contracts';
import { catalogName } from '@ezitutor/core';
import { useCreateRequest, useForm, useParentSettings, useSession } from '@ezitutor/hooks';
import { useLocale, useTranslations } from 'next-intl';
import { withNext } from '@/lib/next-path';
import { ButtonLink } from './button';
import { Checkbox, RadioGroup, SelectField, TextArea, TextField } from './fields';
import { Form } from './form';
import { LoadingRows, Notice } from './states';
import { Verify } from './verify';

// The demo time is always Pakistan time (+05:00), wherever the browser is.
const SHARE = { setting: null, yes: true, no: false } as const;

export function RequestForm({ tutor }: { tutor: PublicTutor }) {
  const t = useTranslations('request');
  const nav = useTranslations('nav');
  const { status, user } = useSession();
  const here = `/tutors/${tutor.slug}/request`;
  if (status === 'loading') return <LoadingRows />;
  if (!user)
    return (
      <>
        <p className="text-lg">{t('needLogin', { name: tutor.name })}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href={withNext('/register', here)}>{nav('register')}</ButtonLink>
          <ButtonLink look="plain" href={withNext('/login', here)}>
            {nav('login')}
          </ButtonLink>
        </div>
      </>
    );
  if (user.role !== 'PARENT') return <Notice tone="warn">{t('onlyParents')}</Notice>;
  if (!user.phoneVerified) return <Verify what="phone" />;
  return <Fields tutor={tutor} />;
}

function Fields({ tutor }: { tutor: PublicTutor }) {
  const t = useTranslations('request');
  const enums = useTranslations('enums');
  const common = useTranslations('common');
  const locale = useLocale();
  const settings = useParentSettings();
  const create = useCreateRequest();
  const only = tutor.offerings.length === 1 ? tutor.offerings[0] : undefined;

  const toBody = (v: typeof form.values): CreateContactRequestInput => ({
    tutorId: tutor.id,
    subjectId: v.subjectId,
    classLevelId: v.classLevelId,
    mode: v.mode as TeachingMode,
    message: v.message || undefined,
    demoRequested: v.demo,
    demoPreferredAt:
      v.demo && v.demoAt ? new Date(`${v.demoAt}:00+05:00`).toISOString() : undefined,
    shareContact: SHARE[v.share],
  });
  const form = useForm({
    schema: createContactRequestSchema,
    initial: {
      subjectId: only?.subject.id ?? '',
      classLevelId: only?.classLevels.length === 1 ? only.classLevels[0]!.id : '',
      mode: (tutor.modes.length === 1 ? tutor.modes[0]! : '') as TeachingMode | '',
      demo: false,
      demoAt: '',
      message: '',
      share: 'setting' as keyof typeof SHARE,
    },
    prepare: (v): unknown => toBody(v),
    onSubmit: (v): Promise<unknown> => create.mutateAsync(toBody(v)),
  });
  const { values, set, errors } = form;
  const classes = tutor.offerings.find((o) => o.subject.id === values.subjectId)?.classLevels ?? [];
  const options = (list: PublicTutor['languages']) =>
    list.map((i) => ({ value: i.id, label: catalogName(i, locale) }));

  if (form.done)
    return (
      <Notice tone="good">
        <h2 className="text-xl font-bold">{t('doneTitle')}</h2>
        <p className="mt-1">{t('doneText', { name: tutor.name })}</p>
        <ButtonLink href="/parent" className="mt-4 mb-1">
          {t('seeRequests')}
        </ButtonLink>
      </Notice>
    );

  return (
    <Form form={form} button={t('submit')} className="space-y-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label={t('subject')}
          value={values.subjectId}
          onChange={(v) => {
            set('subjectId', v);
            set('classLevelId', '');
          }}
          options={options(tutor.offerings.map((o) => o.subject))}
          empty={common('choose')}
          error={errors.subjectId && 'required'}
        />
        <SelectField
          label={t('classLevel')}
          value={values.classLevelId}
          onChange={(v) => set('classLevelId', v)}
          options={options(classes)}
          empty={common('choose')}
          disabled={!values.subjectId}
          error={errors.classLevelId && 'required'}
        />
      </div>
      <RadioGroup
        label={t('mode')}
        value={values.mode}
        onChange={(v) => set('mode', v)}
        options={tutor.modes.map((m) => ({ value: m, label: enums(`mode.${m}`) }))}
        error={errors.mode && 'required'}
      />
      <div>
        <Checkbox label={t('demo')} checked={values.demo} onChange={(v) => set('demo', v)} />
        {values.demo && (
          <TextField
            className="mt-2 max-w-xs"
            label={t('demoAt')}
            optional
            type="datetime-local"
            value={values.demoAt}
            onChange={(v) => {
              set('demoAt', v);
              form.setErrors({});
            }}
            error={errors.demoPreferredAt}
          />
        )}
      </div>
      <TextArea
        label={t('message')}
        optional
        hint={t('messageHint')}
        maxLength={500}
        rows={4}
        value={values.message}
        onChange={(v) => set('message', v)}
        error={errors.message}
      />
      <RadioGroup
        label={t('shareTitle')}
        hint={t('shareHelp')}
        value={values.share}
        onChange={(v) => set('share', v)}
        options={[
          {
            value: 'setting',
            label: t('shareSetting', {
              state: settings.data?.shareContactInfo ? t('shareOn') : t('shareOff'),
            }),
          },
          { value: 'yes', label: t('shareYes') },
          { value: 'no', label: t('shareNo') },
        ]}
      />
    </Form>
  );
}
