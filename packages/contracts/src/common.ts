import { z } from 'zod';
import { ErrorCode } from './enums.js';

/** Pakistani mobile numbers in any common form -> +923001234567, or null. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, '');
  const m = /^(?:\+92|0092|92|0)?(3\d{9})$/.exec(digits);
  return m ? `+92${m[1]}` : null;
}

/** True when free text seems to hold a phone number, email or link. */
export function containsContactInfo(text: string): boolean {
  const compact = text.replace(/[\s\-().]/g, '');
  return (
    /(?:\+?92|0)3\d{9}/.test(compact) ||
    /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text) ||
    /(?:https?:\/\/|www\.|wa\.me)/i.test(text)
  );
}

export const phoneSchema = z
  .string()
  .max(24)
  .refine((v) => normalizePhone(v) !== null, 'phone')
  .transform((v) => normalizePhone(v) as string);

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email('email'));

export const passwordSchema = z.string().min(8, 'passwordShort').max(128);
export const codeSchema = z.string().regex(/^\d{6}$/, 'code');
export const idSchema = z.uuid();
export const isoDate = z.string();
export const personName = z
  .string()
  .trim()
  .min(2, 'required')
  .max(80)
  .refine((v) => !containsContactInfo(v), 'noContactInfo');

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export const paged = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
  });
export type Paged<T> = { items: T[]; page: number; pageSize: number; total: number };

export const okSchema = z.object({ ok: z.literal(true) });
export type Ok = z.infer<typeof okSchema>;

export const apiErrorSchema = z.object({
  code: ErrorCode,
  message: z.string(),
  /** Field path -> message key, for form errors. */
  fields: z.record(z.string(), z.string()).optional(),
  details: z.unknown().optional(),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

/** Zod error -> { "field.path": "messageKey" }. Used by both API and form code. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.') || '_';
    out[path] ??= /^[a-z][a-zA-Z]+$/.test(issue.message) ? issue.message : 'invalid';
  }
  return out;
}
