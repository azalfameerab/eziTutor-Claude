'use client';
import type {
  AdminDocument,
  AdminTutorDetail,
  OwnTutorProfile,
  Qualification,
} from '@ezitutor/contracts';
import { catalogName, formatMinute, groupByWeekday, weekdayName } from '@ezitutor/core';
import { useAdminTutor, useAdminTutorMutation, useApi } from '@ezitutor/hooks';
import { useLocale, useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { ReasonDialog } from '@/components/admin-bits';
import { Button } from '@/components/button';
import { PageTitle } from '@/components/dashboard';
import { Notice, QueryView, useErrorText } from '@/components/states';
import { Avatar, Fee, VerifiedBadge } from '@/components/tutor-bits';

export default function AdminTutor() {
  const { id } = useParams<{ id: string }>();
  const tutor = useAdminTutor(id);
  return <QueryView query={tutor}>{(detail) => <Detail id={id} detail={detail} />}</QueryView>;
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="border-b border-rule py-2.5 sm:grid sm:grid-cols-[12rem_1fr]">
    <dt className="font-semibold">{label}</dt>
    <dd className="min-w-0 break-words">{children}</dd>
  </div>
);

function Detail({ id, detail }: { id: string; detail: AdminTutorDetail }) {
  const t = useTranslations('admin');
  const enums = useTranslations('enums');
  const errorText = useErrorText();
  const p = detail.profile;
  const [asking, setAsking] = useState<'reject' | 'suspend' | null>(null);
  const act = useAdminTutorMutation(
    id,
    (
      api,
      a: { do: 'approve' | 'verify' | 'unverify' } | { do: 'reject' | 'suspend'; reason: string },
    ) => {
      if (a.do === 'approve') return api.admin.approve(id, detail.revision);
      if (a.do === 'reject' || a.do === 'suspend') return api.admin[a.do](id, a.reason);
      return api.admin[a.do](id);
    },
  );
  const waiting = p.status === 'PENDING' || !!p.pendingChanges;

  return (
    <>
      <div className="flex flex-wrap items-center gap-5">
        <Avatar name={p.name} url={p.photoUrl} className="size-20" />
        <div>
          <PageTitle>{p.name}</PageTitle>
          <p className="mt-1 flex flex-wrap items-center gap-3 font-semibold">
            {enums(`profileStatus.${p.status}`)}
            {p.verified && <VerifiedBadge />}
            {detail.accountStatus !== 'ACTIVE' && (
              <span className="text-margin">{enums(`userStatus.${detail.accountStatus}`)}</span>
            )}
          </p>
        </div>
      </div>
      {detail.openReports > 0 && (
        <Notice tone="warn">{t('openReports', { count: detail.openReports })}</Notice>
      )}
      {detail.duplicateCnic && <Notice tone="warn">{t('duplicateCnic')}</Notice>}
      {act.isError && !asking && <Notice tone="bad">{errorText(act.error)}</Notice>}

      {p.pendingChanges && <Changes profile={p} />}

      <div className="flex flex-wrap gap-3">
        {(waiting || p.status === 'SUSPENDED') && (
          <Button busy={act.isPending} onClick={() => act.mutate({ do: 'approve' })}>
            {t(
              p.status === 'SUSPENDED'
                ? 'restore'
                : p.pendingChanges
                  ? 'approveChanges'
                  : 'approveProfile',
            )}
          </Button>
        )}
        {waiting && (
          <Button look="plain" onClick={() => setAsking('reject')}>
            {t('reject')}
          </Button>
        )}
        <Button
          look="plain"
          disabled={act.isPending}
          onClick={() => act.mutate({ do: p.verified ? 'unverify' : 'verify' })}
        >
          {t(p.verified ? 'unverify' : 'verify')}
        </Button>
        {p.status !== 'SUSPENDED' && (
          <Button look="danger" onClick={() => setAsking('suspend')}>
            {t('suspend')}
          </Button>
        )}
      </div>
      {asking && (
        <ReasonDialog
          title={t(asking)}
          onClose={() => setAsking(null)}
          onConfirm={(reason) => act.mutateAsync({ do: asking, reason })}
        />
      )}

      <Documents id={id} documents={detail.documents} />
      <PublicDetails profile={p} />

      <section>
        <h2 className="mb-1 text-xl font-bold">{t('privateTitle')}</h2>
        <p className="mb-3 text-sm text-ink-soft">{t('privateNote')}</p>
        <dl className="border-t border-rule">
          <Row label={t('phone')}>
            {detail.phone} ({t(detail.phoneVerified ? 'confirmed' : 'notConfirmed')})
          </Row>
          <Row label={t('email')}>{detail.email}</Row>
          <Row label={t('address')}>{detail.fullAddress}</Row>
          <Row label={t('cnic')}>{detail.cnic}</Row>
        </dl>
      </section>
    </>
  );
}

function Changes({ profile: p }: { profile: OwnTutorProfile }) {
  const t = useTranslations('admin');
  const form = useTranslations('profileForm');
  const enums = useTranslations('enums.qualification');
  const show = (key: string, from: Partial<OwnTutorProfile>): ReactNode => {
    if (key === 'photoFileId')
      return <Avatar name={p.name} url={from.photoUrl ?? null} className="size-28" />;
    if (key === 'qualification')
      return from.qualification ? enums(from.qualification as Qualification) : '';
    return from[key as 'name' | 'intro' | 'institution'];
  };
  const labels = {
    name: form('name'),
    photoFileId: form('photo'),
    intro: form('intro'),
    qualification: form('qualification'),
    institution: form('institution'),
  };
  const changes = p.pendingChanges ?? {};
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">{t('changesTitle')}</h2>
      <div className="border-t border-rule">
        {Object.entries(labels)
          .filter(([key]) => key in changes)
          .map(([key, label]) => (
            <div key={key} className="border-b border-rule py-4">
              <h3 className="font-semibold">{label}</h3>
              <div className="mt-2 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-ink-soft">{t('current')}</p>
                  <div className="whitespace-pre-line">{show(key, p)}</div>
                </div>
                <div className="bg-pencil-tint p-3">
                  <p className="text-sm text-ink-soft">{t('proposed')}</p>
                  <div className="whitespace-pre-line">{show(key, changes)}</div>
                </div>
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}

function Documents({ id, documents }: { id: string; documents: AdminDocument[] }) {
  const t = useTranslations('admin');
  const enums = useTranslations('enums');
  const empty = useTranslations('documents')('empty');
  const api = useApi();
  const errorText = useErrorText();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [openError, setOpenError] = useState<unknown>(null);
  const review = useAdminTutorMutation(id, (client, v: { doc: string; reason?: string }) =>
    v.reason === undefined
      ? client.admin.approveDocument(v.doc)
      : client.admin.rejectDocument(v.doc, v.reason),
  );
  const open = async (doc: string) => {
    // Opened before waiting, or the browser blocks it as a pop-up
    const tab = window.open('', '_blank');
    setOpenError(null);
    try {
      const { url } = await api.admin.documentUrl(doc);
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      }
    } catch (e) {
      tab?.close();
      setOpenError(e);
    }
  };
  const error = openError ?? (rejecting ? null : review.error);
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">{t('documentsTitle')}</h2>
      {error !== null && (
        <Notice tone="bad" className="mb-3">
          {errorText(error)}
        </Notice>
      )}
      {documents.length === 0 ? (
        <p className="text-ink-soft">{empty}</p>
      ) : (
        <ul className="border-t border-rule">
          {documents.map((d) => (
            <li
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-3"
            >
              <div>
                <p className="font-semibold">{enums(`documentType.${d.type}`)}</p>
                <p className="text-ink-soft">
                  {enums(`reviewStatus.${d.status}`)}
                  {d.note && `. ${d.note}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button look="plain" onClick={() => void open(d.id)}>
                  {t('openDocument')}
                </Button>
                {d.status !== 'APPROVED' && (
                  <Button busy={review.isPending} onClick={() => review.mutate({ doc: d.id })}>
                    {t('approve')}
                  </Button>
                )}
                {d.status !== 'REJECTED' && (
                  <Button look="danger" onClick={() => setRejecting(d.id)}>
                    {t('rejectDocument')}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {rejecting && (
        <ReasonDialog
          title={t('rejectDocument')}
          onClose={() => setRejecting(null)}
          onConfirm={(reason) => review.mutateAsync({ doc: rejecting, reason })}
        />
      )}
    </section>
  );
}

function PublicDetails({ profile: p }: { profile: OwnTutorProfile }) {
  const t = useTranslations('admin');
  const form = useTranslations('profileForm');
  const enums = useTranslations('enums');
  const items = useTranslations('tutorDash.items');
  const none = useTranslations('common')('notSet');
  const locale = useLocale();
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">{t('publicTitle')}</h2>
      <dl className="border-t border-rule">
        <Row label={form('gender')}>{p.gender ? enums(`gender.${p.gender}`) : none}</Row>
        <Row label={form('city')}>
          {p.area && p.city
            ? `${catalogName(p.area, locale)}, ${catalogName(p.city, locale)}`
            : none}
        </Row>
        <Row label={form('qualification')}>
          {p.qualification
            ? `${enums(`qualification.${p.qualification}`)}, ${p.institution ?? none}`
            : none}
        </Row>
        <Row label={form('experience')}>{p.experienceYears ?? none}</Row>
        <Row label={form('subjects')}>
          {p.offerings.map((o) => (
            <p key={o.subject.id}>
              {catalogName(o.subject, locale)}:{' '}
              {o.classLevels.map((c) => catalogName(c, locale)).join(', ')}
            </p>
          ))}
        </Row>
        <Row label={form('modes')}>{p.modes.map((m) => enums(`mode.${m}`)).join(', ') || none}</Row>
        <Row label={items('fee')}>
          {p.feeMin !== null && p.feeMax !== null ? <Fee min={p.feeMin} max={p.feeMax} /> : none}
        </Row>
        <Row label={form('times')}>
          {groupByWeekday(p.availability).map((d) => (
            <p key={d.weekday}>
              {weekdayName(d.weekday, locale)}:{' '}
              {d.slots
                .map(
                  (s) =>
                    `${formatMinute(s.startMinute, locale)} - ${formatMinute(s.endMinute, locale)}`,
                )
                .join(', ')}
            </p>
          ))}
        </Row>
        <Row label={form('languages')}>
          {p.languages.map((l) => catalogName(l, locale)).join(', ') || none}
        </Row>
        <Row label={form('intro')}>
          <span className="whitespace-pre-line">{p.intro ?? none}</span>
        </Row>
      </dl>
    </section>
  );
}
