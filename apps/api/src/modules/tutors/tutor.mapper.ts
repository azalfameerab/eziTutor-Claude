import type {
  CatalogItem,
  Offering,
  OwnTutorProfile,
  PendingChanges,
  PublicTutor,
  TutorCard,
} from '@ezitutor/contracts';
import { profileCompletion } from '@ezitutor/core';
import type { Prisma } from '../../generated/prisma/client.js';
import { catalogSelect } from '../catalog/catalog.service.js';

type PhotoUrl = (photo: { publicKey: string | null } | null) => string | null;

/** Who may be seen by the public. Use this in every public query. */
export const PUBLIC_WHERE = {
  status: 'APPROVED',
  user: { status: 'ACTIVE' },
} satisfies Prisma.TutorProfileWhereInput;

/* Allow-lists: private columns are never even read from the database for public pages. */
export const cardSelect = {
  id: true,
  slug: true,
  name: true,
  photo: { select: { publicKey: true } },
  gender: true,
  city: { select: catalogSelect },
  area: { select: catalogSelect },
  qualification: true,
  institution: true,
  experienceYears: true,
  modes: true,
  feeMin: true,
  feeMax: true,
  verifiedAt: true,
  ratingAvg: true,
  ratingCount: true,
  offerings: {
    select: { subject: { select: catalogSelect }, classLevel: { select: catalogSelect } },
    orderBy: [{ subject: { sortOrder: 'asc' } }, { classLevel: { sortOrder: 'asc' } }],
  },
} satisfies Prisma.TutorProfileSelect;

const availabilitySelect = {
  select: { weekday: true, startMinute: true, endMinute: true },
  orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }],
} satisfies Prisma.TutorProfile$availabilityArgs;
const languagesSelect = {
  select: { language: { select: catalogSelect } },
  orderBy: { language: { sortOrder: 'asc' } },
} satisfies Prisma.TutorProfile$languagesArgs;

export const publicSelect = {
  ...cardSelect,
  intro: true,
  updatedAt: true,
  availability: availabilitySelect,
  languages: languagesSelect,
} satisfies Prisma.TutorProfileSelect;

export const ownSelect = {
  ...publicSelect,
  userId: true,
  status: true,
  rejectionReason: true,
  photoFileId: true,
  pendingChanges: true,
  documents: { select: { type: true, status: true } },
  user: { select: { phoneVerifiedAt: true } },
} satisfies Prisma.TutorProfileSelect;

type CardRow = Prisma.TutorProfileGetPayload<{ select: typeof cardSelect }>;
type PublicRow = Prisma.TutorProfileGetPayload<{ select: typeof publicSelect }>;
export type OwnRow = Prisma.TutorProfileGetPayload<{ select: typeof ownSelect }>;

function groupOfferings(rows: { subject: CatalogItem; classLevel: CatalogItem }[]): Offering[] {
  const map = new Map<string, Offering>();
  for (const { subject, classLevel } of rows) {
    const entry = map.get(subject.id) ?? { subject, classLevels: [] };
    entry.classLevels.push(classLevel);
    map.set(subject.id, entry);
  }
  return [...map.values()];
}

const rating = (r: { ratingAvg: Prisma.Decimal | null }) =>
  r.ratingAvg === null ? null : Number(r.ratingAvg);

/** Approved profiles always have these fields, because submit checks them. */
export function toCard(t: CardRow, photoUrl: PhotoUrl): TutorCard {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    photoUrl: photoUrl(t.photo),
    gender: t.gender!,
    city: t.city!,
    area: t.area!,
    qualification: t.qualification!,
    institution: t.institution!,
    experienceYears: t.experienceYears!,
    modes: t.modes,
    feeMin: t.feeMin!,
    feeMax: t.feeMax!,
    offerings: groupOfferings(t.offerings),
    verified: !!t.verifiedAt,
    ratingAvg: rating(t),
    ratingCount: t.ratingCount,
  };
}

export const toPublic = (t: PublicRow, photoUrl: PhotoUrl): PublicTutor => ({
  ...toCard(t, photoUrl),
  intro: t.intro!,
  languages: t.languages.map((l) => l.language),
  availability: t.availability,
  updatedAt: t.updatedAt.toISOString(),
});

export function completionOf(t: OwnRow) {
  const has = (type: string) => t.documents.some((d) => d.type === type && d.status !== 'REJECTED');
  return profileCompletion({
    name: t.name,
    gender: t.gender,
    cityId: t.city?.id ?? null,
    areaId: t.area?.id ?? null,
    qualification: t.qualification,
    institution: t.institution,
    experienceYears: t.experienceYears,
    offeringCount: t.offerings.length,
    modeCount: t.modes.length,
    feeMin: t.feeMin,
    feeMax: t.feeMax,
    slotCount: t.availability.length,
    languageCount: t.languages.length,
    intro: t.intro,
    phoneVerified: !!t.user.phoneVerifiedAt,
    hasPhoto: !!t.photoFileId,
    hasIdDocument: has('ID_FRONT'),
    hasDegreeDocument: has('DEGREE'),
  });
}

export const toOwn = (
  t: OwnRow,
  photoUrl: PhotoUrl,
  pendingPhotoUrl: string | null,
): OwnTutorProfile => {
  const pending = t.pendingChanges as PendingChanges | null;
  return {
    id: t.id,
    slug: t.slug,
    status: t.status,
    rejectionReason: t.rejectionReason,
    name: t.name,
    photoFileId: t.photoFileId,
    photoUrl: photoUrl(t.photo),
    intro: t.intro,
    qualification: t.qualification,
    institution: t.institution,
    pendingChanges: pending && {
      ...pending,
      ...('photoFileId' in pending && { photoUrl: pendingPhotoUrl }),
    },
    gender: t.gender,
    city: t.city,
    area: t.area,
    experienceYears: t.experienceYears,
    modes: t.modes,
    feeMin: t.feeMin,
    feeMax: t.feeMax,
    offerings: groupOfferings(t.offerings),
    languages: t.languages.map((l) => l.language),
    availability: t.availability,
    verified: !!t.verifiedAt,
    ratingAvg: rating(t),
    ratingCount: t.ratingCount,
    completion: completionOf(t),
  };
};
