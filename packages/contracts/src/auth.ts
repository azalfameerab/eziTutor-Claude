import { z } from 'zod';
import { codeSchema, emailSchema, passwordSchema, personName, phoneSchema } from './common.js';
import { Locale, Role } from './enums.js';

/** Email address or phone number. */
export const identifierSchema = z.union([phoneSchema, emailSchema], { error: 'identifier' });

export const registerSchema = z.object({
  role: Role.exclude(['ADMIN']),
  name: personName,
  phone: phoneSchema,
  email: emailSchema.optional(),
  password: passwordSchema,
});
export type RegisterInput = z.input<typeof registerSchema>;

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, 'required').max(128),
});
export type LoginInput = z.input<typeof loginSchema>;

export const otpRequestSchema = z.object({ phone: phoneSchema });
export type OtpRequestInput = z.input<typeof otpRequestSchema>;
export const otpVerifySchema = z.object({ phone: phoneSchema, code: codeSchema });
export type OtpVerifyInput = z.input<typeof otpVerifySchema>;

export const verifyCodeSchema = z.object({ code: codeSchema });
export type VerifyCodeInput = z.input<typeof verifyCodeSchema>;

export const forgotPasswordSchema = z.object({ identifier: identifierSchema });
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;
export const resetPasswordSchema = z.object({
  identifier: identifierSchema,
  code: codeSchema,
  password: passwordSchema,
});
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;

/** Mobile sends the refresh token in the body. Web uses an httpOnly cookie. */
export const refreshSchema = z.object({ refreshToken: z.string().max(200).optional() });
export type RefreshInput = z.input<typeof refreshSchema>;

export const meSchema = z.object({
  id: z.string(),
  role: Role,
  name: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  phoneVerified: z.boolean(),
  emailVerified: z.boolean(),
  locale: Locale,
});
export type Me = z.infer<typeof meSchema>;

export const authResultSchema = z.object({
  accessToken: z.string(),
  /** Seconds until the access token expires. */
  expiresIn: z.number(),
  /** Only present for non-web clients. */
  refreshToken: z.string().optional(),
  user: meSchema,
});
export type AuthResult = z.infer<typeof authResultSchema>;

export const updateMeSchema = z
  .object({
    name: personName,
    phone: phoneSchema,
    email: emailSchema.nullable(),
    locale: Locale,
  })
  .partial();
export type UpdateMeInput = z.input<typeof updateMeSchema>;
