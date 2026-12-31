import type { ComponentProps } from 'react';
import { Link } from '@/i18n/routing';
import { cx } from '@/lib/cx';

type Look = 'primary' | 'pencil' | 'plain' | 'danger' | 'quiet';
const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2 text-center font-semibold transition-colors disabled:opacity-60';
const looks: Record<Look, string> = {
  primary: 'bg-cover text-white hover:bg-cover-dark',
  pencil: 'bg-pencil text-ink hover:bg-[#ffd04f]',
  plain: 'border border-ink/30 bg-page text-ink hover:border-ink hover:bg-desk',
  danger: 'border border-margin bg-page text-margin hover:bg-margin-tint',
  quiet: 'px-2! text-cover underline underline-offset-4 hover:text-cover-dark',
};
export const buttonClass = (look: Look = 'primary', extra?: string) => cx(base, looks[look], extra);

export function Button({
  look = 'primary',
  busy,
  className,
  children,
  ...props
}: ComponentProps<'button'> & { look?: Look; busy?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || busy}
      aria-busy={busy || undefined}
      className={buttonClass(look, className)}
    >
      {busy && (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-e-transparent"
        />
      )}
      {children}
    </button>
  );
}

export function ButtonLink({
  look = 'primary',
  className,
  ...props
}: ComponentProps<typeof Link> & { look?: Look }) {
  return <Link {...props} className={buttonClass(look, className)} />;
}
