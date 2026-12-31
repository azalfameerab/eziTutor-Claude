'use client';
import {
  CatalogType,
  createCatalogItemSchema,
  updateCatalogItemSchema,
  type AdminCatalogItem,
} from '@ezitutor/contracts';
import { useAdminCatalog, useAdminMutation, useForm } from '@ezitutor/hooks';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { SelectField, TextField } from '@/components/fields';
import { Form } from '@/components/form';
import { Notice, QueryView, useErrorText } from '@/components/states';

export default function AdminLists() {
  const t = useTranslations('admin');
  const [type, setType] = useState<CatalogType>('subjects');
  const [cityId, setCityId] = useState('');
  const cities = useAdminCatalog('cities');
  const items = useAdminCatalog(type);
  const isAreas = type === 'areas';
  return (
    <>
      <PageTitle>{t('navLists')}</PageTitle>
      <div className="flex flex-wrap gap-4">
        <SelectField
          className="w-56"
          label={t('show')}
          value={type}
          onChange={(v) => setType(v as CatalogType)}
          options={CatalogType.options.map((c) => ({ value: c, label: t(`lists.${c}`) }))}
        />
        {isAreas && (
          <SelectField
            className="w-56"
            label={t('lists.cities')}
            value={cityId}
            onChange={setCityId}
            empty={t('allStatuses')}
            options={(cities.data ?? []).map((c) => ({ value: c.id, label: c.nameEn }))}
          />
        )}
      </div>
      {(!isAreas || cityId) && (
        <AddItem key={`${type}${cityId}`} type={type} cityId={isAreas ? cityId : undefined} />
      )}
      <QueryView query={items} rows={6}>
        {(list) => (
          <ul className="border-t border-rule">
            {list
              .filter((i) => !isAreas || !cityId || i.cityId === cityId)
              .map((i) => (
                <Item key={i.id} type={type} item={i} />
              ))}
          </ul>
        )}
      </QueryView>
    </>
  );
}

const toBody = (v: { nameEn: string; nameUr: string; sortOrder: string }) => ({
  nameEn: v.nameEn,
  nameUr: v.nameUr || null,
  sortOrder: Number(v.sortOrder || 0),
});

function ItemFields({
  form,
}: {
  form: Pick<
    ReturnType<typeof useForm<{ nameEn: string; nameUr: string; sortOrder: string }>>,
    'values' | 'set' | 'errors'
  >;
}) {
  const t = useTranslations('admin');
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_1fr_6rem]">
      <TextField
        label={t('nameEn')}
        value={form.values.nameEn}
        onChange={(v) => form.set('nameEn', v)}
        error={form.errors.nameEn}
      />
      <TextField
        label={t('nameUr')}
        optional
        dir="rtl"
        lang="ur"
        value={form.values.nameUr}
        onChange={(v) => form.set('nameUr', v)}
        error={form.errors.nameUr}
      />
      <TextField
        label={t('sortOrder')}
        type="number"
        min={0}
        value={form.values.sortOrder}
        onChange={(v) => form.set('sortOrder', v)}
        error={form.errors.sortOrder}
      />
    </div>
  );
}

function AddItem({ type, cityId }: { type: CatalogType; cityId?: string }) {
  const t = useTranslations('admin');
  const create = useAdminMutation((api, body: Parameters<typeof api.admin.createItem>[1]) =>
    api.admin.createItem(type, body),
  );
  const empty = { nameEn: '', nameUr: '', sortOrder: '' };
  const form = useForm({
    schema: createCatalogItemSchema,
    initial: empty,
    prepare: (v): unknown => ({ ...toBody(v), cityId }),
    onSubmit: async (v): Promise<void> => {
      await create.mutateAsync({ ...toBody(v), cityId });
      form.setValues(empty);
    },
  });
  return (
    <Form form={form} button={t('addItem')} className="space-y-4 rounded-md bg-desk p-5">
      <ItemFields form={form} />
    </Form>
  );
}

function Item({ type, item }: { type: CatalogType; item: AdminCatalogItem }) {
  const t = useTranslations('admin');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const [editing, setEditing] = useState(false);
  const update = useAdminMutation((api, body: Parameters<typeof api.admin.updateItem>[2]) =>
    api.admin.updateItem(type, item.id, body),
  );
  const remove = useAdminMutation((api, _: void) => api.admin.removeItem(type, item.id));
  const form = useForm({
    schema: updateCatalogItemSchema,
    initial: {
      nameEn: item.nameEn,
      nameUr: item.nameUr ?? '',
      sortOrder: String(item.sortOrder),
    },
    prepare: toBody,
    onSubmit: async (v) => {
      await update.mutateAsync(toBody(v));
      setEditing(false);
    },
  });
  const error = editing ? null : (update.error ?? remove.error);
  if (editing)
    return (
      <li className="border-b border-rule py-4">
        <Form
          form={form}
          button={common('save')}
          extra={
            <Button look="quiet" onClick={() => setEditing(false)}>
              {common('cancel')}
            </Button>
          }
        >
          <ItemFields form={form} />
        </Form>
      </li>
    );
  return (
    <li className="border-b border-rule py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className={item.isActive ? 'font-semibold' : 'text-ink-soft line-through'}>
          {item.nameEn}
          {item.nameUr && (
            <bdi lang="ur" className="ms-3 font-normal">
              {item.nameUr}
            </bdi>
          )}
        </p>
        <div className="flex">
          <Button look="quiet" onClick={() => setEditing(true)}>
            {common('edit')}
          </Button>
          <Button
            look="quiet"
            disabled={update.isPending}
            onClick={() => update.mutate({ isActive: !item.isActive })}
          >
            {t(item.isActive ? 'turnOff' : 'turnOn')}
          </Button>
          <Button
            look="quiet"
            className="text-margin!"
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
          >
            {common('delete')}
          </Button>
        </div>
      </div>
      {error && <Notice tone="bad">{errorText(error)}</Notice>}
    </li>
  );
}
