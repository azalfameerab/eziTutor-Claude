import type { Paged } from '@ezitutor/contracts';
import { useTranslations } from 'next-intl';
import { Button, ButtonLink } from './button';

type PageInfo = Pick<Paged<unknown>, 'page' | 'pageSize' | 'total'>;

/** Links for public pages (search engines can follow them), buttons for dashboards. */
export function Pager({
  info,
  href,
  onPage,
}: {
  info: PageInfo;
  href?: (page: number) => string;
  onPage?: (page: number) => void;
}) {
  const t = useTranslations('common');
  const pages = Math.ceil(info.total / info.pageSize);
  if (pages <= 1) return null;
  const go = (page: number, label: string, enabled: boolean) => {
    if (!enabled) return <span className="w-24" />;
    return href ? (
      <ButtonLink look="plain" href={href(page)}>
        {label}
      </ButtonLink>
    ) : (
      <Button look="plain" onClick={() => onPage?.(page)}>
        {label}
      </Button>
    );
  };
  return (
    <nav
      aria-label={t('pageOf', { page: info.page, pages })}
      className="mt-8 flex items-center justify-between gap-3"
    >
      {go(info.page - 1, t('previous'), info.page > 1)}
      <p className="text-ink-soft">{t('pageOf', { page: info.page, pages })}</p>
      {go(info.page + 1, t('next'), info.page < pages)}
    </nav>
  );
}
