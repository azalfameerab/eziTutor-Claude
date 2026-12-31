'use client';
import { updateMeSchema } from '@ezitutor/contracts';
import {
  useApi,
  useForm,
  useParentSettings,
  useSession,
  useUpdateParentSettings,
} from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { leave } from '@/lib/leave';
import { Button } from './button';
import { PageTitle } from './dashboard';
import { Dialog } from './dialog';
import { Switch, TextField } from './fields';
import { Form } from './form';
import { Notice, QueryView, useErrorText } from './states';
import { Verify } from './verify';

export function AccountPage() {
  const t = useTranslations('account');
  const { user, api } = useSession();
  if (!user) return null;
  return (
    <>
      <PageTitle>{t('title')}</PageTitle>
      <Verify key={user.phone} what="phone" />
      <Verify key={user.email} what="email" />
      {user.role === 'PARENT' && <Sharing />}
      <Details />
      {user.role !== 'ADMIN' && <DeleteAccount />}
      <Button
        look="plain"
        onClick={() =>
          void api.auth
            .logout(true)
            .catch(() => undefined)
            .then(leave)
        }
      >
        {t('logoutAll')}
      </Button>
    </>
  );
}

function Sharing() {
  const t = useTranslations('account');
  const settings = useParentSettings();
  const update = useUpdateParentSettings();
  const errorText = useErrorText();
  return (
    <section className="border-y border-rule py-6">
      <QueryView query={settings} rows={1}>
        {({ shareContactInfo: on }) => (
          <>
            <Switch
              label={t('sharingTitle')}
              hint={on ? t('sharingOn') : t('sharingOff')}
              checked={on}
              busy={update.isPending}
              onChange={(shareContactInfo) => update.mutate({ shareContactInfo })}
            />
            {on && <p className="mt-3 max-w-prose text-sm text-ink-soft">{t('sharingNote')}</p>}
            {update.isError && (
              <Notice tone="bad" className="mt-4">
                {errorText(update.error)}
              </Notice>
            )}
          </>
        )}
      </QueryView>
    </section>
  );
}

function Details() {
  const t = useTranslations('account');
  const auth = useTranslations('auth');
  const common = useTranslations('common');
  const api = useApi();
  const { user, setUser } = useSession();
  const form = useForm({
    schema: updateMeSchema,
    initial: { name: user?.name ?? '', phone: user?.phone ?? '', email: user?.email ?? '' },
    prepare: (v) => ({ name: v.name, phone: v.phone || undefined, email: v.email || null }),
    onSubmit: async (v) =>
      setUser(
        await api.me.update({ name: v.name, phone: v.phone || undefined, email: v.email || null }),
      ),
  });
  const field = (name: 'name' | 'phone' | 'email') => ({
    label: auth(name),
    value: form.values[name],
    onChange: (v: string) => form.set(name, v),
    error: form.errors[name],
  });
  return (
    <section>
      <h2 className="mb-4 text-2xl font-bold">{t('details')}</h2>
      <Form
        form={form}
        button={common('save')}
        done={common('saved')}
        className="max-w-lg space-y-5"
      >
        <TextField {...field('name')} autoComplete="name" />
        <TextField {...field('phone')} type="tel" autoComplete="tel" />
        <TextField
          {...field('email')}
          optional
          type="email"
          autoComplete="email"
          hint={t('emailHint')}
        />
        <p className="text-sm text-ink-soft">{t('changeHint')}</p>
      </Form>
    </section>
  );
}

function DeleteAccount() {
  const t = useTranslations('account');
  const api = useApi();
  const [open, setOpen] = useState(false);
  const form = useForm({
    initial: {},
    onSubmit: async () => {
      await api.me.remove();
      leave();
    },
  });
  return (
    <section className="border-y border-rule py-6">
      <h2 className="text-2xl font-bold">{t('deleteTitle')}</h2>
      <p className="mt-2 max-w-prose text-ink-soft">{t('deleteText')}</p>
      <Button look="danger" className="mt-4" onClick={() => setOpen(true)}>
        {t('deleteButton')}
      </Button>
      {open && (
        <Dialog title={t('deleteTitle')} onClose={() => setOpen(false)}>
          <Form form={form} button={t('deleteConfirm')}>
            <p>{t('deleteText')}</p>
          </Form>
        </Dialog>
      )}
    </section>
  );
}
