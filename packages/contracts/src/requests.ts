import { z } from 'zod';
import { catalogItemSchema } from './catalog.js';
import { idSchema, isoDate, pageQuery, paged } from './common.js';
import { RequestStatus, TeachingMode } from './enums.js';

export const createContactRequestSchema = z
  .object({
    tutorId: idSchema,
    subjectId: idSchema,
    classLevelId: idSchema,
    mode: TeachingMode,
    message: z.string().trim().max(500).optional(),
    demoRequested: z.boolean().default(false),
    demoPreferredAt: z.iso.datetime({ offset: true }).optional(),
    /** null or absent = follow the parent's own setting, now and later. */
    shareContact: z.boolean().nullable().default(null),
  })
  .refine((v) => !v.demoPreferredAt || v.demoRequested, {
    path: ['demoPreferredAt'],
    message: 'demoFirst',
  })
  .refine((v) => !v.demoPreferredAt || new Date(v.demoPreferredAt).getTime() > Date.now(), {
    path: ['demoPreferredAt'],
    message: 'futureDate',
  });
export type CreateContactRequestInput = z.input<typeof createContactRequestSchema>;

export const updateContactSharingSchema = z.object({ shareContact: z.boolean().nullable() });
export type UpdateContactSharingInput = z.input<typeof updateContactSharingSchema>;

export const requestListQuerySchema = pageQuery.extend({ status: RequestStatus.optional() });
export type RequestListQuery = z.input<typeof requestListQuerySchema>;

const requestBase = z.object({
  id: z.string(),
  status: RequestStatus,
  subject: catalogItemSchema,
  classLevel: catalogItemSchema,
  mode: TeachingMode,
  message: z.string().nullable(),
  demoRequested: z.boolean(),
  demoPreferredAt: isoDate.nullable(),
  createdAt: isoDate,
  respondedAt: isoDate.nullable(),
  expiresAt: isoDate,
});

/** What the parent sees. tutorPhone is null until the tutor accepts. */
export const parentRequestSchema = requestBase.extend({
  tutor: z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    photoUrl: z.string().nullable(),
    /** False when the profile is no longer public, so do not link to it. */
    isPublic: z.boolean(),
  }),
  tutorPhone: z.string().nullable(),
  shareContact: z.boolean().nullable(),
  /** The result of shareContact plus the parent's own setting. */
  sharingNow: z.boolean(),
});
export type ParentRequest = z.infer<typeof parentRequestSchema>;
export const parentRequestPageSchema = paged(parentRequestSchema);

/** What the tutor sees. parentContact is null unless the parent is sharing it. */
export const tutorRequestSchema = requestBase.extend({
  parentName: z.string(),
  parentContact: z
    .object({ phone: z.string().nullable(), email: z.string().nullable() })
    .nullable(),
});
export type TutorRequest = z.infer<typeof tutorRequestSchema>;
export const tutorRequestPageSchema = paged(tutorRequestSchema);
