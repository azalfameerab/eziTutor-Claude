import { z } from 'zod';
import { FilePurpose } from './enums.js';

export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const DOCUMENT_MIMES = [...PHOTO_MIMES, 'application/pdf'] as const;

export const uploadUrlSchema = z
  .object({
    purpose: FilePurpose,
    mime: z.enum(DOCUMENT_MIMES, { error: 'fileType' }),
    size: z.number().int().min(1).max(MAX_FILE_BYTES, 'fileSize'),
  })
  .refine((v) => v.purpose !== 'PROFILE_PHOTO' || v.mime !== 'application/pdf', {
    path: ['mime'],
    message: 'fileType',
  });
export type UploadUrlInput = z.input<typeof uploadUrlSchema>;

export const uploadUrlResultSchema = z.object({
  fileId: z.string(),
  uploadUrl: z.string(),
  /** Send exactly these headers with the PUT request. */
  headers: z.record(z.string(), z.string()),
});
export type UploadUrlResult = z.infer<typeof uploadUrlResultSchema>;
