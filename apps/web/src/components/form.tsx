'use client';
import type { useForm } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from './button';
import { Notice } from './states';

type FormState = Pick<ReturnType<typeof useForm>, 'submit' | 'busy' | 'formError' | 'done'>;

/** Form frame: submit on Enter, form-level error, busy button, and a short "Saved" message. */
export function Form({
  form,
  button,
  children,
  done,
  className = 'space-y-5',
  extra,
}: {
  form: FormState;
  button: string;
  children: ReactNode;
  /** Shown after success. */
  done?: string;
  className?: string;
  extra?: ReactNode;
}) {
  const t = useTranslations('errors');
  return (
    <form
      noValidate
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        void form.submit();
      }}
    >
      {children}
      {form.formError && <Notice tone="bad">{t(form.formError)}</Notice>}
      {form.done && done && <Notice tone="good">{done}</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" busy={form.busy}>
          {button}
        </Button>
        {extra}
      </div>
    </form>
  );
}
