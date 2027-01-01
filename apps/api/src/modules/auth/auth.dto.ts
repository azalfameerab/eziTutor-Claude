import {
  authResultSchema,
  forgotPasswordSchema,
  loginSchema,
  meSchema,
  otpRequestSchema,
  otpVerifySchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
  updateMeSchema,
  verifyCodeSchema,
} from '@ezitutor/contracts';
import { createZodDto } from '@ezitutor/nest-addons';

export class RegisterDto extends createZodDto(registerSchema) {}
export class LoginDto extends createZodDto(loginSchema) {}
export class OtpRequestDto extends createZodDto(otpRequestSchema) {}
export class OtpVerifyDto extends createZodDto(otpVerifySchema) {}
export class VerifyCodeDto extends createZodDto(verifyCodeSchema) {}
export class ForgotPasswordDto extends createZodDto(forgotPasswordSchema) {}
export class ResetPasswordDto extends createZodDto(resetPasswordSchema) {}
export class RefreshDto extends createZodDto(refreshSchema) {}
export class AuthResultDto extends createZodDto(authResultSchema) {}
export class MeDto extends createZodDto(meSchema) {}
export class UpdateMeDto extends createZodDto(updateMeSchema) {}
