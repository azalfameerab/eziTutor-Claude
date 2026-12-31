'use client';
import {
  Gender,
  TeachingMode,
  TutorSort,
  type CatalogItem,
  type TutorSearchInput,
} from '@ezitutor/contracts';
import { catalogName } from '@ezitutor/core';
import { useAreas } from '@ezitutor/hooks';
import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { searchHref } from '@/lib/search-params';
import { cx } from '@/lib/cx';
import { Button, ButtonLink } from './button';
import { SelectField, TextField } from './fields';

const EXPERIENCE = [1, 3, 5, 10];
const KEYS = [
  'subject',
  'classLevel',
  'city',
  'area',
  'mode',
  'gender',
  'feeMin',
  'feeMax',
  'minExperience',
  'sort',
] as const;
type Values = Record<(typeof KEYS)[number], string>;

export function SearchFilters({
  current,
  subjects,
  classLevels,
  cities,
}: { current: TutorSearchInput } & Record<'subjects' | 'classLevels' | 'cities', CatalogItem[]>) {
  const t = useTranslations('search');
  const enums = useTranslations('enums');
  const any = useTranslations('common')('any');
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [values, setValues] = useState(
    () => Object.fromEntries(KEYS.map((k) => [k, String(current[k] ?? '')])) as Values,
  );
  const areas = useAreas(values.city || undefined);
  const set = (key: keyof Values) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value, ...(key === 'city' && { area: '' }) }));
  const items = (list: CatalogItem[]) =>
    list.map((i) => ({ value: i.slug, label: catalogName(i, locale) }));
  const active = KEYS.filter((k) => k !== 'sort' && current[k] !== undefined).length;

  return (
    <div>
      <Button
        look="plain"
        aria-expanded={open}
        aria-controls="filters"
        onClick={() => setOpen(!open)}
        className="w-full lg:hidden"
      >
        {t('filters')}
        {active > 0 && ` (${active})`}
      </Button>
      <form
        id="filters"
        className={cx(
          'mt-4 grid gap-4 sm:grid-cols-2 lg:mt-0 lg:grid lg:grid-cols-1',
          !open && 'hidden',
        )}
        onSubmit={(e) => {
          e.preventDefault();
          start(() => router.push(searchHref(values)));
          setOpen(false);
        }}
      >
        <SelectField
          label={t('subject')}
          value={values.subject}
          onChange={set('subject')}
          options={items(subjects)}
          empty={any}
        />
        <SelectField
          label={t('classLevel')}
          value={values.classLevel}
          onChange={set('classLevel')}
          options={items(classLevels)}
          empty={any}
        />
        <SelectField
          label={t('city')}
          value={values.city}
          onChange={set('city')}
          options={items(cities)}
          empty={any}
        />
        <SelectField
          label={t('area')}
          value={values.area}
          onChange={set('area')}
          options={items(areas.data ?? [])}
          empty={values.city ? any : t('areaNeedsCity')}
          disabled={!values.city || areas.isPending}
        />
        <SelectField
          label={t('mode')}
          value={values.mode}
          onChange={set('mode')}
          options={TeachingMode.options.map((m) => ({ value: m, label: enums(`mode.${m}`) }))}
          empty={any}
        />
        <SelectField
          label={t('gender')}
          value={values.gender}
          onChange={set('gender')}
          options={Gender.options.map((g) => ({ value: g, label: enums(`gender.${g}`) }))}
          empty={any}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label={t('feeMin')}
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            value={values.feeMin}
            onChange={set('feeMin')}
          />
          <TextField
            label={t('feeMax')}
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            value={values.feeMax}
            onChange={set('feeMax')}
          />
          <p className="col-span-2 -mt-1.5 text-sm text-ink-soft">{t('feeHint')}</p>
        </div>
        <SelectField
          label={t('experience')}
          value={values.minExperience}
          onChange={set('minExperience')}
          options={EXPERIENCE.map((n) => ({
            value: String(n),
            label: t('experienceAtLeast', { count: n }),
          }))}
          empty={any}
        />
        <SelectField
          label={t('sort')}
          value={values.sort || 'recommended'}
          onChange={set('sort')}
          options={TutorSort.options.map((s) => ({ value: s, label: t(`sortOptions.${s}`) }))}
        />
        <div className="flex flex-wrap gap-3 self-end">
          <Button type="submit" busy={pending}>
            {t('apply')}
          </Button>
          {active > 0 && (
            <ButtonLink href="/tutors" look="quiet">
              {t('clear')}
            </ButtonLink>
          )}
        </div>
      </form>
    </div>
  );
}
