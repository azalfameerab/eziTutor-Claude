import { z } from 'zod';
import { catalogItemSchema } from './catalog.js';
import { containsContactInfo, idSchema, isoDate, pageQuery, paged, personName } from './common.js';
import {
  DocumentType,
  Gender,
  ProfileStatus,
  Qualification,
  ReportReason,
  ReviewStatus,
  TeachingMode,
} from './enums.js';

const publicText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !containsContactInfo(v), 'noContactInfo');

export const availabilitySlotSchema = z
  .object({
    /** 0 = Monday ... 6 = Sunday. Times are minutes after midnight, Pakistan time. */
    weekday: z.number().int().min(0).max(6),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
  })
  .refine((s) => s.endMinute > s.startMinute, { path: ['endMinute'], message: 'endAfterStart' });
export type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;

export const offeringSchema = z.object({
  subject: catalogItemSchema,
  classLevels: z.array(catalogItemSchema),
});
export type Offering = z.infer<typeof offeringSchema>;

/* ---------- Public view: an allow-list. Never add private fields here. ---------- */

export const tutorCardSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  photoUrl: z.string().nullable(),
  gender: Gender,
  city: catalogItemSchema,
  area: catalogItemSchema,
  qualification: Qualification,
  institution: z.string(),
  experienceYears: z.number(),
  modes: z.array(TeachingMode),
  /** PKR per month. */
  feeMin: z.number(),
  feeMax: z.number(),
  offerings: z.array(offeringSchema),
  verified: z.boolean(),
  ratingAvg: z.number().nullable(),
  ratingCount: z.number(),
});
export type TutorCard = z.infer<typeof tutorCardSchema>;

export const publicTutorSchema = tutorCardSchema.extend({
  intro: z.string(),
  languages: z.array(catalogItemSchema),
  availability: z.array(availabilitySlotSchema),
  updatedAt: isoDate,
});
export type PublicTutor = z.infer<typeof publicTutorSchema>;

export const TutorSort = z.enum(['recommended', 'fee', 'experience', 'newest']);
export type TutorSort = z.infer<typeof TutorSort>;

const slugParam = z.string().trim().max(80).optional();
/** Filters use slugs so search links are readable and shareable. */
export const tutorSearchSchema = pageQuery.extend({
  subject: slugParam,
  classLevel: slugParam,
  city: slugParam,
  area: slugParam,
  mode: TeachingMode.optional(),
  gender: Gender.optional(),
  feeMin: z.coerce.number().int().min(0).max(1_000_000).optional(),
  feeMax: z.coerce.number().int().min(0).max(1_000_000).optional(),
  minExperience: z.coerce.number().int().min(0).max(60).optional(),
  sort: TutorSort.default('recommended'),
});
export type TutorSearchInput = z.input<typeof tutorSearchSchema>;
export type TutorSearch = z.output<typeof tutorSearchSchema>;
export const tutorPageSchema = paged(tutorCardSchema);

/* ---------- The tutor's own view ---------- */

/** After approval, changes to these wait for an admin while the old values stay live. */
export const REVIEWED_FIELDS = [
  'name',
  'photoFileId',
  'intro',
  'qualification',
  'institution',
] as const;

export const updateTutorProfileSchema = z
  .object({
    name: personName,
    photoFileId: idSchema.nullable(),
    gender: Gender,
    cityId: idSchema,
    areaId: idSchema,
    qualification: Qualification,
    institution: publicText(120).min(2, 'required'),
    experienceYears: z.number().int().min(0).max(60),
    modes: z
      .array(TeachingMode)
      .min(1, 'required')
      .max(3)
      .refine((v) => new Set(v).size === v.length),
    feeMin: z.number().int().min(500, 'feeRange').max(1_000_000, 'feeRange'),
    feeMax: z.number().int().min(500, 'feeRange').max(1_000_000, 'feeRange'),
    intro: publicText(1000).min(40, 'introShort'),
  })
  .partial()
  .refine((v) => (v.feeMin === undefined) === (v.feeMax === undefined), {
    path: ['feeMax'],
    message: 'required',
  })
  .refine((v) => v.feeMin === undefined || v.feeMax === undefined || v.feeMax >= v.feeMin, {
    path: ['feeMax'],
    message: 'feeOrder',
  })
  .refine((v) => (v.cityId === undefined) === (v.areaId === undefined), {
    path: ['areaId'],
    message: 'required',
  });
export type UpdateTutorProfileInput = z.input<typeof updateTutorProfileSchema>;

export const setOfferingsSchema = z.object({
  offerings: z
    .array(
      z.object({
        subjectId: idSchema,
        classLevelIds: z.array(idSchema).min(1, 'required').max(40),
      }),
    )
    .max(30)
    .refine((v) => new Set(v.map((o) => o.subjectId)).size === v.length, 'duplicate'),
});
export type SetOfferingsInput = z.input<typeof setOfferingsSchema>;

export const setAvailabilitySchema = z.object({
  slots: z
    .array(availabilitySlotSchema)
    .max(42)
    .refine((slots) => {
      const sorted = [...slots].sort(
        (a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute,
      );
      return sorted.every((s, i) => {
        const prev = sorted[i - 1];
        return !prev || prev.weekday !== s.weekday || prev.endMinute <= s.startMinute;
      });
    }, 'overlap'),
});
export type SetAvailabilityInput = z.input<typeof setAvailabilitySchema>;

export const setLanguagesSchema = z.object({ languageIds: z.array(idSchema).max(15) });
export type SetLanguagesInput = z.input<typeof setLanguagesSchema>;

export const CompletionKey = z.enum([
  'basics',
  'location',
  'education',
  'experience',
  'subjects',
  'modes',
  'fee',
  'availability',
  'languages',
  'intro',
  'phone',
  'photo',
  'documents',
]);
export type CompletionKey = z.infer<typeof CompletionKey>;

export const completionSchema = z.object({
  percent: z.number(),
  canSubmit: z.boolean(),
  items: z.array(z.object({ key: CompletionKey, done: z.boolean(), required: z.boolean() })),
});
export type Completion = z.infer<typeof completionSchema>;

const reviewedValues = {
  name: z.string(),
  photoFileId: z.string().nullable(),
  photoUrl: z.string().nullable(),
  intro: z.string().nullable(),
  qualification: Qualification.nullable(),
  institution: z.string().nullable(),
};
export const pendingChangesSchema = z.object(reviewedValues).partial();
export type PendingChanges = z.infer<typeof pendingChangesSchema>;

export const ownTutorProfileSchema = z.object({
  id: z.string(),
  slug: z.string(),
  status: ProfileStatus,
  rejectionReason: z.string().nullable(),
  ...reviewedValues,
  pendingChanges: pendingChangesSchema.nullable(),
  gender: Gender.nullable(),
  city: catalogItemSchema.nullable(),
  area: catalogItemSchema.nullable(),
  experienceYears: z.number().nullable(),
  modes: z.array(TeachingMode),
  feeMin: z.number().nullable(),
  feeMax: z.number().nullable(),
  offerings: z.array(offeringSchema),
  languages: z.array(catalogItemSchema),
  availability: z.array(availabilitySlotSchema),
  verified: z.boolean(),
  ratingAvg: z.number().nullable(),
  ratingCount: z.number(),
  completion: completionSchema,
});
export type OwnTutorProfile = z.infer<typeof ownTutorProfileSchema>;

export const cnicSchema = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ''))
  .refine((v) => /^\d{13}$/.test(v), 'cnic');

export const updateTutorPrivateSchema = z
  .object({ fullAddress: z.string().trim().min(5, 'required').max(300), cnic: cnicSchema })
  .partial();
export type UpdateTutorPrivateInput = z.input<typeof updateTutorPrivateSchema>;

export const tutorPrivateSchema = z.object({
  fullAddress: z.string().nullable(),
  /** Masked, for example *********1234. */
  cnicMasked: z.string().nullable(),
});
export type TutorPrivate = z.infer<typeof tutorPrivateSchema>;

export const createDocumentSchema = z.object({ type: DocumentType, fileId: idSchema });
export type CreateDocumentInput = z.input<typeof createDocumentSchema>;

export const tutorDocumentSchema = z.object({
  id: z.string(),
  type: DocumentType,
  status: ReviewStatus,
  note: z.string().nullable(),
  mime: z.string(),
  createdAt: isoDate,
});
export type TutorDocument = z.infer<typeof tutorDocumentSchema>;

export const createReportSchema = z.object({
  reason: ReportReason,
  details: z.string().trim().max(1000).optional(),
});
export type CreateReportInput = z.input<typeof createReportSchema>;
