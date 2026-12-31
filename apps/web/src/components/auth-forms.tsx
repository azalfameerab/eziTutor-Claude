'use client';
import {
  forgotPasswordSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  registerSchema,
  resetPasswordSchema,
  type AuthResult,
} from '@ezitutor/contracts';
import { dashboardPath } from '@ezitutor/core';
import { useApi, useForm, useSession } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useRouter } from '@/i18n/routing';
import { cx } from '@/lib/cx';
import { withNext } from '@/lib/next-path';
import { Button, ButtonLink } from './button';
import { RadioGroup, TextField } from './fields';
import { Form } from './form';
import { Notice } from './states';

const textLink = 'font-semibold text-cover underline underline-offset-4';

/** Saves the user and moves on. Also sends people away who are already logged in. */
function useEnter(next: string | null) {
  const { user, setUser } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (user) router.replace(next ?? dashboardPath(user.role));
  }, [user, next, router]);
  return (result: AuthResult) => setUser(result.user);
}

export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="wrap max-w-lg! py-10 md:py-16">
      <h1 className="mb-6 text-3xl font-bold sm:text-4xl">{title}</h1>
      {children}
    </div>
  );
}

export function LoginForm({ next }: { next: string | null }) {
  const t = useTranslations('auth');
  const [mode, setMode] = useState<'password' | 'code'>('password');
  const enter = useEnter(next);
  return (
    <AuthFrame title={t('loginTitle')}>
      <div className="mb-6 grid grid-cols-2 border-b-2 border-rule">
        {(['password', 'code'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cx(
              '-mb-0.5 min-h-12 border-b-4 font-semibold',
              mode === m ? 'border-cover text-cover' : 'border-transparent text-ink-soft',
            )}
          >
            {t(m === 'password' ? 'withPassword' : 'withCode')}
          </button>
        ))}
      </div>
      {mode === 'password' ? <PasswordLogin enter={enter} /> : <CodeLogin enter={enter} />}
      <p className="mt-8 border-t border-rule pt-5">
        {t('noAccount')}{' '}
        <Link href={withNext('/register', next)} className={textLink}>
          {t('register')}
        </Link>
      </p>
    </AuthFrame>
  );
}

function PasswordLogin({ enter }: { enter: (r: AuthResult) => void }) {
  const t = useTranslations('auth');
  const api = useApi();
  const form = useForm({
    schema: loginSchema,
    initial: { identifier: '', password: '' },
    onSubmit: async (v) => enter(await api.auth.login(v)),
  });
  return (
    <Form
      form={form}
      button={t('login')}
      extra={
        <Link href="/forgot-password" className={textLink}>
          {t('forgot')}
        </Link>
      }
    >
      <TextField
        label={t('identifier')}
        autoComplete="username"
        value={form.values.identifier}
        onChange={(v) => form.set('identifier', v)}
        error={form.errors.identifier}
      />
      <TextField
        label={t('password')}
        type="password"
        autoComplete="current-password"
        value={form.values.password}
        onChange={(v) => form.set('password', v)}
        error={form.errors.password}
      />
    </Form>
  );
}

const CodeField = ({
  form,
}: {
  form: {
    values: { code: string };
    set: (key: 'code', value: string) => void;
    errors: Record<string, string>;
  };
}) => {
  const t = useTranslations('auth');
  return (
    <TextField
      label={t('code')}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      value={form.values.code}
      onChange={(v) => form.set('code', v)}
      error={form.errors.code}
    />
  );
};

function CodeLogin({ enter }: { enter: (r: AuthResult) => void }) {
  const t = useTranslations('auth');
  const api = useApi();
  const [phone, setPhone] = useState<string | null>(null);
  const ask = useForm({
    schema: otpRequestSchema,
    initial: { phone: '' },
    onSubmit: async (v) => {
      await api.auth.requestOtp(v);
      setPhone(v.phone);
    },
  });
  const verify = useForm({
    schema: otpVerifySchema,
    prepare: (v) => ({ ...v, phone }),
    initial: { code: '' },
    onSubmit: async ({ code }) => enter(await api.auth.verifyOtp({ phone: phone ?? '', code })),
  });
  if (!phone)
    return (
      <Form form={ask} button={t('sendCode')}>
        <TextField
          label={t('phone')}
          hint={t('phoneHint')}
          type="tel"
          autoComplete="tel"
          value={ask.values.phone}
          onChange={(v) => ask.set('phone', v)}
          error={ask.errors.phone}
        />
      </Form>
    );
  return (
    <Form
      form={verify}
      button={t('login')}
      extra={
        <Button look="quiet" busy={ask.busy} onClick={() => void ask.submit()}>
          {t('sendCodeAgain')}
        </Button>
      }
    >
      <Notice>{t('codeSent', { target: phone })}</Notice>
      <CodeField form={verify} />
    </Form>
  );
}

export function RegisterForm({
  next,
  initialRole,
}: {
  next: string | null;
  initialRole: 'PARENT' | 'TUTOR';
}) {
  const t = useTranslations('auth');
  const api = useApi();
  const enter = useEnter(next);
  const form = useForm({
    schema: registerSchema,
    initial: { role: initialRole, name: '', phone: '', email: '', password: '' },
    prepare: (v) => ({ ...v, email: v.email || undefined }),
    onSubmit: async (v) => enter(await api.auth.register({ ...v, email: v.email || undefined })),
  });
  const field = (name: 'name' | 'phone' | 'email' | 'password') => ({
    value: form.values[name],
    onChange: (v: string) => form.set(name, v),
    error: form.errors[name],
  });
  return (
    <AuthFrame title={t('registerTitle')}>
      <Form form={form} button={t('register')}>
        <RadioGroup
          row
          label={t('iAm')}
          value={form.values.role}
          onChange={(v) => form.set('role', v)}
          options={[
            { value: 'PARENT', label: t('parent'), hint: t('parentHint') },
            { value: 'TUTOR', label: t('tutor'), hint: t('tutorHint') },
          ]}
        />
        <TextField label={t('name')} autoComplete="name" {...field('name')} />
        <TextField
          label={t('phone')}
          hint={t('phoneHint')}
          type="tel"
          autoComplete="tel"
          {...field('phone')}
        />
        <TextField
          label={t('email')}
          optional
          type="email"
          autoComplete="email"
          {...field('email')}
        />
        <TextField
          label={t('password')}
          hint={t('passwordHint')}
          type="password"
          autoComplete="new-password"
          {...field('password')}
        />
        <p className="text-ink-soft">
          {t.rich('agree', {
            terms: (c) => (
              <Link href="/terms" className={textLink}>
                {c}
              </Link>
            ),
            privacy: (c) => (
              <Link href="/privacy" className={textLink}>
                {c}
              </Link>
            ),
          })}
        </p>
      </Form>
      <p className="mt-8 border-t border-rule pt-5">
        {t('haveAccount')}{' '}
        <Link href={withNext('/login', next)} className={textLink}>
          {t('login')}
        </Link>
      </p>
    </AuthFrame>
  );
}

export function ForgotForm() {
  const t = useTranslations('auth');
  const api = useApi();
  const [identifier, setIdentifier] = useState<string | null>(null);
  const ask = useForm({
    schema: forgotPasswordSchema,
    initial: { identifier: '' },
    onSubmit: async (v) => {
      await api.auth.forgotPassword(v);
      setIdentifier(v.identifier);
    },
  });
  const reset = useForm({
    schema: resetPasswordSchema,
    initial: { code: '', password: '' },
    prepare: (v) => ({ ...v, identifier }),
    onSubmit: (v) => api.auth.resetPassword({ ...v, identifier: identifier ?? '' }),
  });
  return (
    <AuthFrame title={t('forgotTitle')}>
      {reset.done ? (
        <>
          <Notice tone="good">{t('resetDone')}</Notice>
          <ButtonLink href="/login" className="mt-5">
            {t('login')}
          </ButtonLink>
        </>
      ) : identifier ? (
        <Form form={reset} button={t('resetButton')}>
          <Notice>{t('codeSent', { target: identifier })}</Notice>
          <CodeField form={reset} />
          <TextField
            label={t('newPassword')}
            hint={t('passwordHint')}
            type="password"
            autoComplete="new-password"
            value={reset.values.password}
            onChange={(v) => reset.set('password', v)}
            error={reset.errors.password}
          />
        </Form>
      ) : (
        <Form form={ask} button={t('sendCode')}>
          <p className="text-ink-soft">{t('forgotLead')}</p>
          <TextField
            label={t('identifier')}
            autoComplete="username"
            value={ask.values.identifier}
            onChange={(v) => ask.set('identifier', v)}
            error={ask.errors.identifier}
          />
        </Form>
      )}
    </AuthFrame>
  );
}
