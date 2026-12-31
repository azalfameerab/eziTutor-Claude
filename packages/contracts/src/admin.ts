import { z } from 'zod';
import { emailSchema, idSchema, isoDate, pageQuery, paged } from './common.js';
import {
  DocumentType,
  ProfileStatus,
  ReportReason,
  ReportStatus,
  ReviewStatus,
  Role,
  UserStatus,
} from './enums.js';
import { ownTutorProfileSchema } from './tutor.js';

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'required').max(80),
  email: emailSchema,
  message: z.string().trim().min(10, 'messageShort').max(2000),
});
export type ContactMessageInput = z.input<typeof contactMessageSchema>;

export const adminStatsSchema = z.object({
  tutorsWaiting: z.number(),
  documentsWaiting: z.number(),
  reportsOpen: z.number(),
  messagesOpen: z.number(),
  tutorsLive: z.number(),
  parents: z.number(),
  requests: z.number(),
  requestsAccepted: z.number(),
});
export type AdminStats = z.infer<typeof adminStatsSchema>;

/** `waiting` = new profiles, changed profiles and unchecked documents. */
export const adminTutorQuerySchema = pageQuery.extend({
  status: ProfileStatus.optional(),
  waiting: z.enum(['true']).optional(),
  q: z.string().trim().max(80).optional(),
});
export type AdminTutorQuery = z.input<typeof adminTutorQuerySchema>;

export const adminTutorRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string().nullable(),
  status: ProfileStatus,
  verified: z.boolean(),
  hasPendingChanges: z.boolean(),
  documentsWaiting: z.number(),
  submittedAt: isoDate.nullable(),
});
export type AdminTutorRow = z.infer<typeof adminTutorRowSchema>;
export const adminTutorPageSchema = paged(adminTutorRowSchema);

export const adminDocumentSchema = z.object({
  id: z.string(),
  type: DocumentType,
  status: ReviewStatus,
  note: z.string().nullable(),
  mime: z.string(),
  createdAt: isoDate,
});
export type AdminDocument = z.infer<typeof adminDocumentSchema>;

export const adminTutorDetailSchema = z.object({
  profile: ownTutorProfileSchema,
  userId: z.string(),
  accountStatus: UserStatus,
  phone: z.string().nullable(),
  phoneVerified: z.boolean(),
  email: z.string().nullable(),
  fullAddress: z.string().nullable(),
  cnic: z.string().nullable(),
  /** Another tutor account uses the same CNIC. */
  duplicateCnic: z.boolean(),
  documents: z.array(adminDocumentSchema),
  openReports: z.number(),
  /** Send back when approving, so an admin never approves text they have not seen. */
  revision: z.string(),
});
export type AdminTutorDetail = z.infer<typeof adminTutorDetailSchema>;

export const approveTutorSchema = z.object({ revision: z.string().max(40) });
export type ApproveTutorInput = z.input<typeof approveTutorSchema>;
export const reasonSchema = z.object({ reason: z.string().trim().min(5, 'required').max(500) });
export type ReasonInput = z.input<typeof reasonSchema>;

export const documentUrlSchema = z.object({ url: z.string(), expiresIn: z.number() });
export type DocumentUrl = z.infer<typeof documentUrlSchema>;

export const adminReportQuerySchema = pageQuery.extend({ status: ReportStatus.optional() });
export type AdminReportQuery = z.input<typeof adminReportQuerySchema>;
export const adminReportSchema = z.object({
  id: z.string(),
  reason: ReportReason,
  details: z.string().nullable(),
  status: ReportStatus,
  resolution: z.string().nullable(),
  createdAt: isoDate,
  tutor: z.object({ id: z.string(), name: z.string() }),
  reporter: z.object({ id: z.string(), name: z.string(), role: Role }),
});
export type AdminReport = z.infer<typeof adminReportSchema>;
export const adminReportPageSchema = paged(adminReportSchema);
export const updateReportSchema = z.object({
  status: ReportStatus.exclude(['OPEN']),
  resolution: z.string().trim().max(1000).optional(),
});
export type UpdateReportInput = z.input<typeof updateReportSchema>;

export const adminUserQuerySchema = pageQuery.extend({
  role: Role.optional(),
  status: UserStatus.optional(),
  q: z.string().trim().max(80).optional(),
});
export type AdminUserQuery = z.input<typeof adminUserQuerySchema>;
export const adminUserSchema = z.object({
  id: z.string(),
  role: Role,
  name: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  status: UserStatus,
  createdAt: isoDate,
});
export type AdminUser = z.infer<typeof adminUserSchema>;
export const adminUserPageSchema = paged(adminUserSchema);
export const updateUserStatusSchema = z.object({ status: UserStatus.exclude(['DELETED']) });
export type UpdateUserStatusInput = z.input<typeof updateUserStatusSchema>;

export const adminMessageSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  message: z.string(),
  handled: z.boolean(),
  createdAt: isoDate,
});
export type AdminMessage = z.infer<typeof adminMessageSchema>;
export const adminMessagePageSchema = paged(adminMessageSchema);
export const updateMessageSchema = z.object({ handled: z.boolean() });

export const auditLogSchema = z.object({
  id: z.string(),
  action: z.string(),
  actorName: z.string().nullable(),
  targetType: z.string(),
  targetId: z.string(),
  details: z.unknown().nullable(),
  createdAt: isoDate,
});
export type AuditLog = z.infer<typeof auditLogSchema>;
export const auditLogPageSchema = paged(auditLogSchema);
export const idParamSchema = z.object({ id: idSchema });
