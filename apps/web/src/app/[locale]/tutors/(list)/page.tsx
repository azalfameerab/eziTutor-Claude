import type { CatalogItem } from '@ezitutor/contracts';
import { catalogName } from '@ezitutor/core';
import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ButtonLink } from '@/components/button';
import { Pager } from '@/components/pager';
import { SearchFilters } from '@/components/search-filters';
import { Empty } from '@/components/states';
import { TutorList } from '@/components/tutor-bits';
import { listsApi, orElse, publicApi } from '@/lib/api-server';
import { pageMetadata } from '@/lib/metadata';
import { readSearch, searchHref } from '@/lib/search-params';

const lists = () =>
  Promise.all([
    orElse(listsApi.catalog.subjects(), []),
    orElse(listsApi.catalog.classLevels(), []),
    orElse(listsApi.catalog.cities(), []),
  ]);

async function heading(
  locale: Locale,
  search: ReturnType<typeof readSearch>,
  subjects: CatalogItem[],
  cities: CatalogItem[],
) {
  const t = await getTranslations({ locale, namespace: 'search' });
  const name = (list: CatalogItem[], slug?: string) => {
    const item = list.find((i) => i.slug === slug);
    return item && catalogName(item, locale);
  };
  const subject = name(subjects, search.subject);
  const city = name(cities, search.city);
  const what = subject ?? t('anyTutor');
  if (city) return { title: t('titleIn', { what, city }), what };
  return { title: subject ? t('titleFor', { what }) : t('title'), what };
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<'/[locale]/tutors'>): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const search = readSearch(await searchParams);
  const [subjects, , cities] = await lists();
  const { title, what } = await heading(locale, search, subjects, cities);
  const t = await getTranslations({ locale, namespace: 'search' });
  // Google should index subject and city pages, not every mix of filters.
  const { subject, city, page } = search;
  const extra = Object.keys(search).some((k) => !['subject', 'city', 'page'].includes(k));
  return {
    ...pageMetadata(locale, searchHref({ subject, city, page }), title, t('description', { what })),
    ...(extra && { robots: { index: false, follow: true } }),
  };
}

export default async function SearchPage({ params, searchParams }: PageProps<'/[locale]/tutors'>) {
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  const search = readSearch(await searchParams);
  const [t, [subjects, classLevels, cities], result] = await Promise.all([
    getTranslations('search'),
    lists(),
    publicApi.tutors.search(search),
  ]);
  const { title } = await heading(locale, search, subjects, cities);

  return (
    <div className="wrap pt-8 md:pt-12">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-12">
        {/* The key resets the form when the address changes, for example with the back button. */}
        <SearchFilters
          key={searchHref(search)}
          current={search}
          {...{ subjects, classLevels, cities }}
        />
        <section aria-live="polite">
          <h2 className="mb-3 text-lg font-semibold">{t('results', { count: result.total })}</h2>
          {result.items.length ? (
            <TutorList tutors={result.items} />
          ) : (
            <Empty title={t('emptyTitle')} text={t('emptyText')}>
              <ButtonLink href="/tutors" look="plain">
                {t('clear')}
              </ButtonLink>
            </Empty>
          )}
          <Pager info={result} href={(page) => searchHref({ ...search, page })} />
        </section>
      </div>
    </div>
  );
}
