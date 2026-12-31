import type { ParentRequest, RequestStatus, TutorRequest } from '@ezitutor/contracts';
import { canParentSeeTutorPhone, canTutorSeeParentContact, isSharingContact } from '@ezitutor/core';
import { iso, isoOrNull } from '../../common/dto.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { catalogSelect } from '../catalog/catalog.service.js';

const contactSelect = {
  status: true,
  phone: true,
  phoneVerifiedAt: true,
  email: true,
  emailVerifiedAt: true,
} satisfies Prisma.UserSelect;

export const requestInclude = {
  subject: { select: catalogSelect },
  classLevel: { select: catalogSelect },
  parent: {
    select: { shareContactInfo: true, user: { select: { name: true, ...contactSelect } } },
  },
  tutor: {
    select: {
      id: true,
      slug: true,
      name: true,
      status: true,
      photo: { select: { publicKey: true } },
      user: { select: contactSelect },
    },
  },
} satisfies Prisma.ContactRequestInclude;

export type RequestRow = Prisma.ContactRequestGetPayload<{ include: typeof requestInclude }>;

/** A waiting request counts as expired the moment its time is up, before the hourly job runs. */
export const statusNow = (r: { status: RequestStatus; expiresAt: Date }): RequestStatus =>
  r.status === 'PENDING' && r.expiresAt <= new Date() ? 'EXPIRED' : r.status;

const base = (r: RequestRow) => ({
  id: r.id,
  status: statusNow(r),
  subject: r.subject,
  classLevel: r.classLevel,
  mode: r.mode,
  message: r.message,
  demoRequested: r.demoRequested,
  demoPreferredAt: isoOrNull(r.demoPreferredAt),
  createdAt: iso(r.createdAt),
  respondedAt: isoOrNull(r.respondedAt),
  expiresAt: iso(r.expiresAt),
});

const isTutorActive = (r: RequestRow) =>
  r.tutor.user.status === 'ACTIVE' && r.tutor.status !== 'SUSPENDED';

/*
 * These two functions are the only code that returns contact details to another user.
 * Both ask the shared policy in @ezitutor/core first. Unconfirmed details are never shared,
 * because they may belong to someone else.
 */
export function toParentView(
  r: RequestRow,
  photoUrl: (p: { publicKey: string | null } | null) => string | null,
): ParentRequest {
  const tutorUser = r.tutor.user;
  const visible = canParentSeeTutorPhone({ status: statusNow(r), tutorActive: isTutorActive(r) });
  return {
    ...base(r),
    tutor: {
      id: r.tutor.id,
      slug: r.tutor.slug,
      name: r.tutor.name,
      photoUrl: photoUrl(r.tutor.photo),
      isPublic: r.tutor.status === 'APPROVED' && tutorUser.status === 'ACTIVE',
    },
    tutorPhone: visible && tutorUser.phoneVerifiedAt ? tutorUser.phone : null,
    shareContact: r.shareContactOverride,
    sharingNow: isSharingContact(r.shareContactOverride, r.parent.shareContactInfo),
  };
}

export function toTutorView(r: RequestRow): TutorRequest {
  const user = r.parent.user;
  const visible = canTutorSeeParentContact({
    status: statusNow(r),
    shareContactOverride: r.shareContactOverride,
    parentSetting: r.parent.shareContactInfo,
    parentActive: user.status === 'ACTIVE',
    tutorActive: isTutorActive(r),
  });
  return {
    ...base(r),
    parentName: user.name,
    parentContact: visible
      ? {
          phone: user.phoneVerifiedAt ? user.phone : null,
          email: user.emailVerifiedAt ? user.email : null,
        }
      : null,
  };
}
