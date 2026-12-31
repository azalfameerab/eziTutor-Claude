'use client';
import {
  Gender,
  PHOTO_MIMES,
  Qualification,
  setAvailabilitySchema,
  setLanguagesSchema,
  setOfferingsSchema,
  TeachingMode,
  updateTutorProfileSchema,
  type OwnTutorProfile,
} from '@ezitutor/contracts';
import { catalogName, minuteToTime, timeToMinute, weekdayName } from '@ezitutor/core';
import { useAreas, useCatalog, useForm, useProfileMutation } from '@ezitutor/hooks';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button, buttonClass } from './button';
import { Checkbox, FieldError, SelectField, TextArea, TextField } from './fields';
import { Form } from './form';
import { Notice, QueryView, useErrorText } from './states';
import { Avatar } from './tutor-bits';

type Props = { profile: OwnTutorProfile };

const Section = ({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) => (
  <section className="border-t border-rule pt-6">
    <h2 className="text-2xl font-bold">{title}</h2>
    {hint && <p className="mt-1 text-ink-soft">{hint}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

function useSave() {
  const t = useTranslations('common');
  const update = useProfileMutation((api, body: Parameters<typeof api.tutor.update>[0]) =>
    api.tutor.update(body),
  );
  return { update: update.mutateAsync, button: t('save'), done: t('saved') };
}

/** "" -> undefined, so an empty number is reported as missing and not as 0. */
const number = (v: string) => (v === '' ? undefined : Number(v));

export function PhotoForm({ profile }: Props) {
  const t = useTranslations('profileForm');
  const errorText = useErrorText();
  const save = useProfileMutation(async (api, file: File | null) =>
    api.tutor.update({ photoFileId: file && (await api.files.upload('PROFILE_PHOTO', file)) }),
  );
  return (
    <Section title={t('photo')} hint={t('photoHint')}>
      <div className="flex flex-wrap items-center gap-5">
        <Avatar name={profile.name} url={profile.photoUrl} className="size-28" />
        <label
          className={buttonClass(
            'plain',
            'cursor-pointer focus-within:outline-3 focus-within:outline-pencil',
          )}
        >
          {save.isPending ? t('uploading') : t('photoAdd')}
          <input
            type="file"
            accept={PHOTO_MIMES.join(',')}
            disabled={save.isPending}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) save.mutate(file);
              e.target.value = '';
            }}
          />
        </label>
        {profile.photoFileId && (
          <Button look="quiet" disabled={save.isPending} onClick={() => save.mutate(null)}>
            {t('photoRemove')}
          </Button>
        )}
      </div>
      {save.isError && (
        <Notice tone="bad" className="mt-4">
          {errorText(save.error)}
        </Notice>
      )}
    </Section>
  );
}

export function AboutForm({ profile }: Props) {
  const t = useTranslations('profileForm');
  const enums = useTranslations('enums');
  const choose = useTranslations('common')('choose');
  const locale = useLocale();
  const cities = useCatalog('cities');
  const save = useSave();
  const toBody = (v: {
    name: string;
    gender: string;
    cityId: string;
    areaId: string;
    intro: string;
  }) => ({
    name: v.name,
    gender: v.gender as Gender,
    cityId: v.cityId,
    areaId: v.areaId,
    intro: v.intro,
  });
  const form = useForm({
    schema: updateTutorProfileSchema,
    initial: {
      name: profile.name,
      gender: profile.gender ?? '',
      cityId: profile.city?.id ?? '',
      areaId: profile.area?.id ?? '',
      intro: profile.intro ?? '',
    },
    prepare: toBody,
    onSubmit: (v) => save.update(toBody(v)),
  });
  const { values, set, errors } = form;
  const areas = useAreas(cities.data?.find((c) => c.id === values.cityId)?.slug);
  return (
    <Section title={t('aboutYou')}>
      <Form form={form} button={save.button} done={save.done}>
        <TextField
          label={t('name')}
          value={values.name}
          onChange={(v) => set('name', v)}
          error={errors.name}
        />
        <SelectField
          label={t('gender')}
          value={values.gender}
          onChange={(v) => set('gender', v)}
          options={Gender.options.map((g) => ({ value: g, label: enums(`gender.${g}`) }))}
          empty={choose}
          error={errors.gender && 'required'}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label={t('city')}
            value={values.cityId}
            onChange={(v) => {
              set('cityId', v);
              set('areaId', '');
            }}
            options={(cities.data ?? []).map((c) => ({
              value: c.id,
              label: catalogName(c, locale),
            }))}
            empty={choose}
            error={errors.cityId && 'required'}
          />
          <SelectField
            label={t('area')}
            value={values.areaId}
            onChange={(v) => set('areaId', v)}
            options={(areas.data ?? []).map((a) => ({
              value: a.id,
              label: catalogName(a, locale),
            }))}
            empty={choose}
            disabled={!values.cityId}
            error={errors.areaId && 'required'}
          />
        </div>
        <TextArea
          label={t('intro')}
          hint={t('introHint')}
          rows={6}
          maxLength={1000}
          value={values.intro}
          onChange={(v) => set('intro', v)}
          error={errors.intro}
        />
      </Form>
    </Section>
  );
}

export function EducationForm({ profile }: Props) {
  const t = useTranslations('profileForm');
  const enums = useTranslations('enums.qualification');
  const choose = useTranslations('common')('choose');
  const save = useSave();
  const toBody = (v: { qualification: string; institution: string; experience: string }) => ({
    qualification: v.qualification as Qualification,
    institution: v.institution,
    // NaN fails the check, so an empty box shows an error
    experienceYears: number(v.experience) ?? NaN,
  });
  const form = useForm({
    schema: updateTutorProfileSchema,
    initial: {
      qualification: profile.qualification ?? '',
      institution: profile.institution ?? '',
      experience: String(profile.experienceYears ?? ''),
    },
    prepare: toBody,
    onSubmit: (v) => save.update(toBody(v)),
  });
  const { values, set, errors } = form;
  return (
    <Section title={t('education')}>
      <Form form={form} button={save.button} done={save.done}>
        <SelectField
          label={t('qualification')}
          value={values.qualification}
          onChange={(v) => set('qualification', v)}
          options={Qualification.options.map((q) => ({ value: q, label: enums(q) }))}
          empty={choose}
          error={errors.qualification && 'required'}
        />
        <TextField
          label={t('institution')}
          value={values.institution}
          onChange={(v) => set('institution', v)}
          error={errors.institution}
        />
        <TextField
          className="max-w-40"
          label={t('experience')}
          type="number"
          inputMode="numeric"
          min={0}
          max={60}
          value={values.experience}
          onChange={(v) => set('experience', v)}
          error={errors.experienceYears}
        />
      </Form>
    </Section>
  );
}

export function TeachingForm({ profile }: Props) {
  const t = useTranslations('profileForm');
  const enums = useTranslations('enums.modeForTutor');
  const save = useSave();
  const toBody = (v: { modes: TeachingMode[]; feeMin: string; feeMax: string }) => ({
    modes: v.modes,
    feeMin: number(v.feeMin) ?? 0,
    feeMax: number(v.feeMax) ?? 0,
  });
  const form = useForm({
    schema: updateTutorProfileSchema,
    initial: {
      modes: profile.modes,
      feeMin: String(profile.feeMin ?? ''),
      feeMax: String(profile.feeMax ?? ''),
    },
    prepare: toBody,
    onSubmit: (v) => save.update(toBody(v)),
  });
  const { values, set, errors } = form;
  return (
    <Section title={t('teaching')}>
      <Form form={form} button={save.button} done={save.done}>
        <fieldset>
          <legend className="font-semibold">{t('modes')}</legend>
          {TeachingMode.options.map((m) => (
            <Checkbox
              key={m}
              label={enums(m)}
              checked={values.modes.includes(m)}
              onChange={(on) =>
                set('modes', on ? [...values.modes, m] : values.modes.filter((x) => x !== m))
              }
            />
          ))}
          <FieldError error={errors.modes} />
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t('feeMin')}
            hint={t('feeHint')}
            type="number"
            inputMode="numeric"
            step={500}
            value={values.feeMin}
            onChange={(v) => set('feeMin', v)}
            error={errors.feeMin}
          />
          <TextField
            label={t('feeMax')}
            type="number"
            inputMode="numeric"
            step={500}
            value={values.feeMax}
            onChange={(v) => set('feeMax', v)}
            error={errors.feeMax}
          />
        </div>
      </Form>
    </Section>
  );
}

const firstError = (errors: Record<string, string>) => Object.values(errors)[0];

export function OfferingsForm({ profile }: Props) {
  const t = useTranslations('profileForm');
  const common = useTranslations('common');
  const locale = useLocale();
  const subjects = useCatalog('subjects');
  const classLevels = useCatalog('classLevels');
  const save = useProfileMutation((api, body: Parameters<typeof api.tutor.setOfferings>[0]) =>
    api.tutor.setOfferings(body),
  );
  const form = useForm({
    schema: setOfferingsSchema,
    initial: {
      offerings: profile.offerings.map((o) => ({
        subject: o.subject,
        classLevelIds: o.classLevels.map((c) => c.id),
      })),
    },
    prepare: (v) => ({
      offerings: v.offerings.map((o) => ({
        subjectId: o.subject.id,
        classLevelIds: o.classLevelIds,
      })),
    }),
    onSubmit: (v) =>
      save.mutateAsync({
        offerings: v.offerings.map((o) => ({
          subjectId: o.subject.id,
          classLevelIds: o.classLevelIds,
        })),
      }),
  });
  const { offerings } = form.values;
  const change = (next: typeof offerings) => {
    form.setErrors({});
    form.set('offerings', next);
  };
  return (
    <Section title={t('subjects')} hint={t('subjectsHint')}>
      <QueryView query={classLevels} rows={2}>
        {(levels) => (
          <Form form={form} button={common('save')} done={common('saved')}>
            {offerings.map((o, i) => (
              <fieldset key={o.subject.id} className="rounded-md border border-rule p-4">
                <legend className="px-1 text-lg font-bold">{catalogName(o.subject, locale)}</legend>
                <div className="grid sm:grid-cols-2">
                  {levels.map((l) => (
                    <Checkbox
                      key={l.id}
                      label={catalogName(l, locale)}
                      checked={o.classLevelIds.includes(l.id)}
                      onChange={(on) =>
                        change(
                          offerings.map((x) =>
                            x === o
                              ? {
                                  ...o,
                                  classLevelIds: on
                                    ? [...o.classLevelIds, l.id]
                                    : o.classLevelIds.filter((c) => c !== l.id),
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  ))}
                </div>
                <FieldError error={form.errors[`offerings.${i}.classLevelIds`]} />
                <Button look="quiet" onClick={() => change(offerings.filter((x) => x !== o))}>
                  {t('removeSubject', { name: catalogName(o.subject, locale) })}
                </Button>
              </fieldset>
            ))}
            <SelectField
              label={t('addSubject')}
              value=""
              empty={common('choose')}
              options={(subjects.data ?? [])
                .filter((s) => !offerings.some((o) => o.subject.id === s.id))
                .map((s) => ({ value: s.id, label: catalogName(s, locale) }))}
              onChange={(id) => {
                const subject = subjects.data?.find((s) => s.id === id);
                if (subject) change([...offerings, { subject, classLevelIds: [] }]);
              }}
            />
            <FieldError error={form.errors.offerings} />
          </Form>
        )}
      </QueryView>
    </Section>
  );
}

interface TimeRow {
  key: number;
  weekday: number;
  start: string;
  end: string;
}
let nextKey = 0;

export function AvailabilityForm({ profile }: Props) {
  const t = useTranslations('profileForm');
  const common = useTranslations('common');
  const locale = useLocale();
  const save = useProfileMutation((api, body: Parameters<typeof api.tutor.setAvailability>[0]) =>
    api.tutor.setAvailability(body),
  );
  const toBody = (v: { rows: TimeRow[] }) => ({
    slots: v.rows.map((r) => ({
      weekday: r.weekday,
      startMinute: timeToMinute(r.start) ?? -1,
      // The time box cannot show 24:00, so 23:59 means the end of the day
      endMinute: r.end === '23:59' ? 1440 : (timeToMinute(r.end) ?? -1),
    })),
  });
  const form = useForm({
    schema: setAvailabilitySchema,
    initial: {
      rows: profile.availability.map((s) => ({
        key: nextKey++,
        weekday: s.weekday,
        start: minuteToTime(s.startMinute),
        end: minuteToTime(s.endMinute),
      })),
    },
    prepare: toBody,
    onSubmit: (v) => save.mutateAsync(toBody(v)),
  });
  const { rows } = form.values;
  const change = (next: TimeRow[]) => {
    form.setErrors({});
    form.set('rows', next);
  };
  const box = 'min-h-11 rounded-sm border border-ink/40 bg-page px-2';
  return (
    <Section title={t('times')} hint={t('timesHint')}>
      <Form form={form} button={common('save')} done={common('saved')}>
        <div className="border-t border-rule">
          {Array.from({ length: 7 }, (_, weekday) => {
            const day = weekdayName(weekday, locale);
            return (
              <div
                key={weekday}
                className="grid gap-2 border-b border-rule py-3 sm:grid-cols-[8rem_1fr]"
              >
                <h3 className="flex min-h-11 items-center font-semibold">{day}</h3>
                <div className="space-y-2">
                  {rows
                    .filter((r) => r.weekday === weekday)
                    .map((r) => (
                      <div key={r.key} className="flex flex-wrap items-center gap-2">
                        {(['start', 'end'] as const).map((side) => (
                          <input
                            key={side}
                            type="time"
                            aria-label={`${day}, ${t(side === 'start' ? 'from' : 'to')}`}
                            value={r[side]}
                            onChange={(e) =>
                              change(
                                rows.map((x) => (x === r ? { ...r, [side]: e.target.value } : x)),
                              )
                            }
                            className={box}
                          />
                        ))}
                        <Button
                          look="quiet"
                          aria-label={t('removeTime', { day })}
                          onClick={() => change(rows.filter((x) => x !== r))}
                        >
                          {common('delete')}
                        </Button>
                        <FieldError
                          error={
                            form.errors[`slots.${rows.indexOf(r)}.endMinute`] ??
                            (form.errors[`slots.${rows.indexOf(r)}.startMinute`] && 'required')
                          }
                        />
                      </div>
                    ))}
                  <Button
                    look="quiet"
                    aria-label={t('addTime', { day })}
                    onClick={() =>
                      change([...rows, { key: nextKey++, weekday, start: '16:00', end: '18:00' }])
                    }
                  >
                    {common('add')}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        <FieldError error={form.errors.slots} />
      </Form>
    </Section>
  );
}

export function LanguagesForm({ profile }: Props) {
  const t = useTranslations('profileForm');
  const common = useTranslations('common');
  const locale = useLocale();
  const languages = useCatalog('languages');
  const save = useProfileMutation((api, body: Parameters<typeof api.tutor.setLanguages>[0]) =>
    api.tutor.setLanguages(body),
  );
  const form = useForm({
    schema: setLanguagesSchema,
    initial: { languageIds: profile.languages.map((l) => l.id) },
    onSubmit: (v) => save.mutateAsync(v),
  });
  const { languageIds } = form.values;
  return (
    <Section title={t('languages')}>
      <QueryView query={languages} rows={1}>
        {(list) => (
          <Form form={form} button={common('save')} done={common('saved')}>
            <div className="grid sm:grid-cols-3">
              {list.map((l) => (
                <Checkbox
                  key={l.id}
                  label={catalogName(l, locale)}
                  checked={languageIds.includes(l.id)}
                  onChange={(on) =>
                    form.set(
                      'languageIds',
                      on ? [...languageIds, l.id] : languageIds.filter((x) => x !== l.id),
                    )
                  }
                />
              ))}
            </div>
            <FieldError error={firstError(form.errors)} />
          </Form>
        )}
      </QueryView>
    </Section>
  );
}
