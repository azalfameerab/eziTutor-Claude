'use client';
import { useTranslations } from 'next-intl';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

const control =
  'block min-h-11 w-full rounded-sm border bg-page px-3 py-2 text-base text-ink placeholder:text-ink-soft/70 disabled:bg-desk disabled:text-ink-soft';

function useFieldText() {
  const t = useTranslations('fields');
  return (key: string) => {
    const known = key as Parameters<typeof t>[0];
    return t.has(known) ? t(known) : t('invalid');
  };
}

export function FieldError({ id, error }: { id?: string; error?: string }) {
  const text = useFieldText();
  return error ? (
    <p id={id} role="alert" className="mt-1.5 text-sm font-semibold text-margin">
      {text(error)}
    </p>
  ) : null;
}

interface Shared {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
}

function Field({
  label,
  hint,
  error,
  optional,
  className,
  children,
}: Shared & {
  children: (a11y: {
    id: string;
    'aria-invalid'?: true;
    'aria-describedby'?: string;
    className: string;
  }) => ReactNode;
}) {
  const t = useTranslations('common');
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-ink-soft"> ({t('optional')})</span>}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': described || undefined,
        className: cx(control, error ? 'border-margin' : 'border-ink/40'),
      })}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

type Native<T extends 'input' | 'textarea' | 'select'> = Omit<
  ComponentProps<T>,
  'className' | 'id' | 'onChange' | 'value'
>;

export function TextField({
  label,
  hint,
  error,
  optional,
  className,
  onChange,
  ...props
}: Shared & Native<'input'> & { value: string; onChange: (value: string) => void }) {
  return (
    <Field {...{ label, hint, error, optional, className }}>
      {(a11y) => <input {...props} {...a11y} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

export function TextArea({
  label,
  hint,
  error,
  optional,
  className,
  onChange,
  ...props
}: Shared & Native<'textarea'> & { value: string; onChange: (value: string) => void }) {
  return (
    <Field {...{ label, hint, error, optional, className }}>
      {(a11y) => (
        <textarea rows={5} {...props} {...a11y} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export interface Option {
  value: string;
  label: string;
}
export function SelectField({
  label,
  hint,
  error,
  optional,
  className,
  onChange,
  options,
  empty,
  ...props
}: Shared &
  Native<'select'> & {
    value: string;
    onChange: (value: string) => void;
    options: Option[];
    /** Text of the first, empty choice. */
    empty?: string;
  }) {
  return (
    <Field {...{ label, hint, error, optional, className }}>
      {(a11y) => (
        <select {...props} {...a11y} onChange={(e) => onChange(e.target.value)}>
          {empty !== undefined && <option value="">{empty}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function Checkbox({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-cover"
      />
      <span>
        {label}
        {hint && <span className="block text-sm text-ink-soft">{hint}</span>}
      </span>
    </label>
  );
}

export function RadioGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  error,
  hint,
  row,
}: {
  label: string;
  options: { value: T; label: string; hint?: string }[];
  value: T | '';
  onChange: (value: T) => void;
  error?: string;
  hint?: string;
  row?: boolean;
}) {
  const name = useId();
  return (
    <fieldset aria-describedby={error || hint ? `${name}-more` : undefined}>
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className={cx('grid gap-2', row && 'sm:grid-cols-2')}>
        {options.map((o) => (
          <label
            key={o.value}
            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-sm border border-ink/30 px-3 py-2.5 has-checked:border-cover has-checked:bg-cover-tint"
          >
            <input
              type="radio"
              name={name}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="mt-0.5 size-5 shrink-0 accent-cover"
            />
            <span>
              {o.label}
              {o.hint && <span className="block text-sm text-ink-soft">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      <div id={`${name}-more`}>
        {hint && <p className="mt-1.5 text-sm text-ink-soft">{hint}</p>}
        <FieldError error={error} />
      </div>
    </fieldset>
  );
}

export function Switch({
  label,
  hint,
  checked,
  onChange,
  busy,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  busy?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-5">
      <div>
        <p id={id} className="font-semibold">
          {label}
        </p>
        {hint && (
          <p id={`${id}-hint`} className="mt-1 max-w-prose text-ink-soft">
            {hint}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        disabled={busy}
        onClick={() => onChange(!checked)}
        className={cx(
          'mt-0.5 flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors disabled:opacity-60',
          checked ? 'justify-end bg-cover' : 'justify-start bg-ink-soft',
        )}
      >
        <span className="size-6 rounded-full bg-page" />
      </button>
    </div>
  );
}
