'use client';
import { verifyCodeSchema } from '@ezitutor/contracts';
import { useApi, useForm, useSession } from '@ezitutor/hooks';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from './button';
import { TextField } from './fields';
import { Form } from './form';
import { Notice, useErrorText } from './states';

/** Asks for the code that proves a phone or email. Shows nothing when it is already confirmed. */
export function Verify({ what }: { what: 'phone' | 'email' }) {
  const t = useTranslations('verify');
  const auth = useTranslations('auth');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorText = useErrorText();
  const { user, setUser } = useSession();
  // A phone code is sent at registration. An email code is only sent when asked for.
  const [asked, setAsked] = useState(what === 'phone');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const form = useForm({
    schema: verifyCodeSchema,
    initial: { code: '' },
    onSubmit: async ({ code }) => {
      setUser(await (what === 'phone' ? api.auth.verifyPhone : api.auth.verifyEmail)({ code }));
      await queryClient.invalidateQueries({ queryKey: ['tutor', 'profile'] });
    },
  });
  const target = what === 'phone' ? user?.phone : user?.email;
  if (!user || !target || (what === 'phone' ? user.phoneVerified : user.emailVerified)) return null;

  const send = async () => {
    setSending(true);
    try {
      await (what === 'phone' ? api.auth.sendPhoneCode() : api.auth.sendEmailCode());
      setAsked(true);
      setMessage({ ok: true, text: t('resent') });
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      setSending(false);
    }
  };
  const text =
    what === 'email' ? 'emailText' : user.role === 'TUTOR' ? 'phoneTutor' : 'phoneParent';

  return (
    <section className="rounded-md border border-pencil bg-pencil-tint p-5">
      <h2 className="text-xl font-bold">{t(what === 'phone' ? 'phoneTitle' : 'emailTitle')}</h2>
      <p className="mt-1 max-w-prose">
        {t.rich(text, { target: () => <bdi className="font-semibold">{target}</bdi> } as never)}
      </p>
      <div className="mt-4">
        {asked ? (
          <Form
            form={form}
            button={t('confirm')}
            extra={
              <Button look="quiet" busy={sending} onClick={() => void send()}>
                {auth('sendCodeAgain')}
              </Button>
            }
          >
            <TextField
              className="max-w-56"
              label={auth('code')}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={form.values.code}
              onChange={(v) => form.set('code', v)}
              error={form.errors.code}
            />
          </Form>
        ) : (
          <Button busy={sending} onClick={() => void send()}>
            {t('send')}
          </Button>
        )}
      </div>
      {message && (
        <Notice tone={message.ok ? 'good' : 'bad'} className="mt-4">
          {message.text}
        </Notice>
      )}
    </section>
  );
}
