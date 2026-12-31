'use client';
import { contactMessageSchema } from '@ezitutor/contracts';
import { useApi, useForm } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { TextArea, TextField } from './fields';
import { Form } from './form';
import { Notice } from './states';

export function ContactForm() {
  const t = useTranslations('contact');
  const api = useApi();
  const form = useForm({
    schema: contactMessageSchema,
    initial: { name: '', email: '', message: '' },
    onSubmit: api.contactMessages.send,
  });
  if (form.done) return <Notice tone="good">{t('done')}</Notice>;
  const field = (name: 'name' | 'email' | 'message') => ({
    label: t(name),
    value: form.values[name],
    onChange: (v: string) => form.set(name, v),
    error: form.errors[name],
  });
  return (
    <Form form={form} button={t('submit')} className="max-w-lg space-y-5 text-base">
      <TextField {...field('name')} autoComplete="name" />
      <TextField {...field('email')} type="email" autoComplete="email" />
      <TextArea {...field('message')} maxLength={2000} />
    </Form>
  );
}
