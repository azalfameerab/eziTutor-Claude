'use client';
import { DOCUMENT_MIMES, DocumentType, updateTutorPrivateSchema } from '@ezitutor/contracts';
import {
  useApi,
  useDocumentMutation,
  useDocuments,
  useForm,
  useTutorPrivate,
} from '@ezitutor/hooks';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { TutorPrivate } from '@ezitutor/contracts';
import { Button, buttonClass } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { SelectField, TextField } from '@/components/fields';
import { Form } from '@/components/form';
import { Notice, QueryView, useErrorText } from '@/components/states';

export default function Documents() {
  const t = useTranslations('documents');
  const details = useTutorPrivate();
  return (
    <div className="max-w-2xl space-y-10">
      <PageTitle>{t('title')}</PageTitle>
      <Notice>
        <p className="font-semibold">{t('privateNote')}</p>
        <p className="mt-1">{t('badgeNote')}</p>
      </Notice>
      <Uploads />
      <section className="border-t border-rule pt-6">
        <h2 className="mb-4 text-2xl font-bold">{t('privateTitle')}</h2>
        <QueryView query={details} rows={1}>
          {(data) => <PrivateForm data={data} />}
        </QueryView>
      </section>
    </div>
  );
}

function PrivateForm({ data }: { data: TutorPrivate }) {
  const t = useTranslations('documents');
  const common = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const toBody = (v: { fullAddress: string; cnic: string }) => ({
    fullAddress: v.fullAddress || undefined,
    cnic: v.cnic || undefined,
  });
  const form = useForm({
    schema: updateTutorPrivateSchema,
    initial: { fullAddress: data.fullAddress ?? '', cnic: '' },
    prepare: toBody,
    onSubmit: async (v) => {
      queryClient.setQueryData(['tutor', 'private'], await api.tutor.updatePrivate(toBody(v)));
      form.set('cnic', '');
    },
  });
  return (
    <Form form={form} button={common('save')} done={common('saved')}>
      <TextField
        label={t('address')}
        autoComplete="street-address"
        value={form.values.fullAddress}
        onChange={(v) => form.set('fullAddress', v)}
        error={form.errors.fullAddress}
      />
      <TextField
        label={t('cnic')}
        hint={data.cnicMasked ? t('cnicSaved', { masked: data.cnicMasked }) : undefined}
        inputMode="numeric"
        autoComplete="off"
        placeholder="35202-1234567-1"
        value={form.values.cnic}
        onChange={(v) => form.set('cnic', v)}
        error={form.errors.cnic}
      />
    </Form>
  );
}

function Uploads() {
  const t = useTranslations('documents');
  const enums = useTranslations('enums');
  const common = useTranslations('common');
  const uploading = useTranslations('profileForm')('uploading');
  const errorText = useErrorText();
  const documents = useDocuments();
  const [type, setType] = useState<DocumentType>('ID_FRONT');
  const add = useDocumentMutation(async (api, file: File) =>
    api.tutor.addDocument({ type, fileId: await api.files.upload('TUTOR_DOCUMENT', file) }),
  );
  const remove = useDocumentMutation((api, id: string) => api.tutor.removeDocument(id));
  const error = add.error ?? remove.error;
  return (
    <>
      <section>
        <h2 className="mb-4 text-2xl font-bold">{t('uploadTitle')}</h2>
        <div className="flex flex-wrap items-end gap-3">
          <SelectField
            className="w-64"
            label={t('type')}
            value={type}
            onChange={(v) => setType(v as DocumentType)}
            options={DocumentType.options.map((d) => ({
              value: d,
              label: enums(`documentType.${d}`),
            }))}
          />
          <label
            className={buttonClass(
              'primary',
              'cursor-pointer focus-within:outline-3 focus-within:outline-pencil',
            )}
          >
            {add.isPending ? uploading : t('file')}
            <input
              type="file"
              accept={DOCUMENT_MIMES.join(',')}
              disabled={add.isPending}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) add.mutate(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        <p className="mt-2 text-sm text-ink-soft">{t('fileHint')}</p>
        {error && (
          <Notice tone="bad" className="mt-4">
            {errorText(error)}
          </Notice>
        )}
      </section>
      <section>
        <h2 className="mb-2 text-2xl font-bold">{t('listTitle')}</h2>
        <QueryView query={documents} rows={2}>
          {(list) =>
            list.length === 0 ? (
              <p className="text-ink-soft">{t('empty')}</p>
            ) : (
              <ul className="border-t border-rule">
                {list.map((d) => (
                  <li
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-3"
                  >
                    <div>
                      <p className="font-semibold">{enums(`documentType.${d.type}`)}</p>
                      <p className="text-ink-soft">{enums(`reviewStatus.${d.status}`)}</p>
                      {d.note && <p className="text-margin">{t('note', { note: d.note })}</p>}
                    </div>
                    {d.status !== 'APPROVED' && (
                      <Button
                        look="quiet"
                        busy={remove.isPending}
                        onClick={() => remove.mutate(d.id)}
                      >
                        {common('delete')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )
          }
        </QueryView>
      </section>
    </>
  );
}
