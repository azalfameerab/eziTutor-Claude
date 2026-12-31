'use client';
import type { CatalogItem } from '@ezitutor/contracts';
import { catalogName } from '@ezitutor/core';
import { useLocale, useTranslations } from 'next-intl';
import { useId, useState, useTransition } from 'react';
import { getPathname, useRouter } from '@/i18n/routing';
import { searchHref } from '@/lib/search-params';
import { Button } from './button';

/** The name label on the front of an exercise book, used as the search form. */
export function LabelSearch({
  subjects,
  classLevels,
  cities,
}: Record<'subjects' | 'classLevels' | 'cities', CatalogItem[]>) {
  const t = useTranslations('home');
  const any = useTranslations('common')('any');
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const [pending, start] = useTransition();
  const [values, setValues] = useState({ subject: '', classLevel: '', city: '' });
  const rows = [
    ['subject', t('labelSubject'), subjects],
    ['classLevel', t('labelClass'), classLevels],
    ['city', t('labelCity'), cities],
  ] as const;

  return (
    <form
      action={getPathname({ locale, href: '/tutors' })}
      onSubmit={(e) => {
        e.preventDefault();
        start(() => router.push(searchHref(values)));
      }}
      className="rounded-md bg-page p-2 text-ink shadow-[0_10px_0_-2px_rgb(8_58_47/0.9)]"
    >
      <div className="rounded-sm border-2 border-margin p-5 outline-1 outline-offset-[-7px] outline-margin sm:p-8">
        {rows.map(([name, label, items]) => (
          <div key={name} className="flex items-end gap-3 border-b-2 border-rule pt-3">
            <label
              htmlFor={`${id}-${name}`}
              className="w-20 shrink-0 pb-2 font-semibold text-margin"
            >
              {label}
            </label>
            <select
              id={`${id}-${name}`}
              name={name}
              value={values[name]}
              onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
              className="min-h-11 w-full min-w-0 bg-transparent text-xl font-semibold"
            >
              <option value="">{any}</option>
              {items.map((i) => (
                <option key={i.id} value={i.slug}>
                  {catalogName(i, locale)}
                </option>
              ))}
            </select>
          </div>
        ))}
        <Button type="submit" look="pencil" busy={pending} className="mt-7 min-h-13 w-full text-lg">
          {t('search')}
        </Button>
      </div>
    </form>
  );
}
