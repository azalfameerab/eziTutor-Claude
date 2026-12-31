import { z } from 'zod';

export const Role = z.enum(['PARENT', 'TUTOR', 'ADMIN']);
export type Role = z.infer<typeof Role>;

export const UserStatus = z.enum(['ACTIVE', 'SUSPENDED', 'DELETED']);
export type UserStatus = z.infer<typeof UserStatus>;

export const Gender = z.enum(['FEMALE', 'MALE']);
export type Gender = z.infer<typeof Gender>;

export const TeachingMode = z.enum(['ONLINE', 'PARENT_HOME', 'TUTOR_HOME']);
export type TeachingMode = z.infer<typeof TeachingMode>;

export const Qualification = z.enum([
  'MATRIC',
  'INTERMEDIATE',
  'BACHELORS',
  'MASTERS',
  'MPHIL',
  'PHD',
  'OTHER',
]);
export type Qualification = z.infer<typeof Qualification>;

export const ProfileStatus = z.enum(['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']);
export type ProfileStatus = z.infer<typeof ProfileStatus>;

export const DocumentType = z.enum(['ID_FRONT', 'ID_BACK', 'DEGREE', 'OTHER']);
export type DocumentType = z.infer<typeof DocumentType>;

export const ReviewStatus = z.enum(['PENDING', 'APPROVED', 'REJECTED']);
export type ReviewStatus = z.infer<typeof ReviewStatus>;

export const RequestStatus = z.enum(['PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'EXPIRED']);
export type RequestStatus = z.infer<typeof RequestStatus>;

export const ReportReason = z.enum([
  'FAKE_PROFILE',
  'WRONG_INFORMATION',
  'BAD_BEHAVIOUR',
  'SAFETY_CONCERN',
  'OTHER',
]);
export type ReportReason = z.infer<typeof ReportReason>;

export const ReportStatus = z.enum(['OPEN', 'RESOLVED', 'DISMISSED']);
export type ReportStatus = z.infer<typeof ReportStatus>;

export const FilePurpose = z.enum(['PROFILE_PHOTO', 'TUTOR_DOCUMENT']);
export type FilePurpose = z.infer<typeof FilePurpose>;

export const Locale = z.enum(['en', 'ur']);
export type Locale = z.infer<typeof Locale>;

/** Machine-readable error codes. Clients translate these; they never show raw server text. */
export const ErrorCode = z.enum([
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'RATE_LIMITED',
  'INTERNAL',
  'PHONE_TAKEN',
  'EMAIL_TAKEN',
  'CODE_INVALID',
  'CODE_COOLDOWN',
  'PHONE_NOT_VERIFIED',
  'ACCOUNT_SUSPENDED',
  'PROFILE_INCOMPLETE',
  'PROFILE_CHANGED',
  'DOCUMENTS_NOT_CHECKED',
  'REQUEST_ALREADY_PENDING',
  'REQUEST_NOT_PENDING',
  'REQUEST_LIMIT',
  'SUBJECT_NOT_OFFERED',
  'MODE_NOT_OFFERED',
  'ALREADY_REPORTED',
  'FILE_INVALID',
  'UPLOADS_OFF',
  'IN_USE',
]);
export type ErrorCode = z.infer<typeof ErrorCode>;
