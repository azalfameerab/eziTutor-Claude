import { Body, Controller, Headers, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthResult } from '@ezitutor/contracts';
import type { CookieOptions, Request, Response } from 'express';
import { ZodResponse } from '@ezitutor/nest-addons';
import { CurrentUser, Public, type AuthUser } from '../../common/auth.js';
import { Action, OK, OkDto } from '../../common/dto.js';
import { StrictLimit } from '../../common/throttle.js';
import { API_PREFIX, isProduction } from '../../config.js';
import {
  AuthResultDto,
  ForgotPasswordDto,
  LoginDto,
  MeDto,
  OtpRequestDto,
  OtpVerifyDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyCodeDto,
} from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { REFRESH_DAYS, SessionsService } from './sessions.service.js';

const COOKIE = 'ezt_refresh';
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: `/${API_PREFIX}/auth`,
};
const isWeb = (req: Request) => req.headers['x-client'] === 'web';

@ApiTags('Auth')
@ApiHeader({
  name: 'X-Client',
  required: false,
  description: 'Send "web" to keep the refresh token in an httpOnly cookie instead of the body.',
})
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
  ) {}

  /** Browsers never see the refresh token, so a script on the page cannot steal it. */
  private reply(req: Request, res: Response, result: AuthResult): AuthResult {
    if (!isWeb(req)) return result;
    const { refreshToken, ...body } = result;
    if (refreshToken)
      res.cookie(COOKIE, refreshToken, { ...cookieOptions, maxAge: REFRESH_DAYS * 86_400_000 });
    return body;
  }

  @Public()
  @StrictLimit()
  @Post('register')
  @ApiOperation({ summary: 'Create a parent or tutor account and send a phone code' })
  @ZodResponse({ status: 201, type: AuthResultDto })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('user-agent') agent?: string,
  ) {
    return this.reply(req, res, await this.auth.register(dto, agent));
  }

  @Public()
  @StrictLimit()
  @Action()
  @Post('login')
  @ApiOperation({ summary: 'Log in with email or phone and password' })
  @ZodResponse({ status: 200, type: AuthResultDto })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('user-agent') agent?: string,
  ) {
    return this.reply(req, res, await this.auth.login(dto, agent));
  }

  @Public()
  @StrictLimit()
  @Action()
  @Post('otp/request')
  @ApiOperation({ summary: 'Send a login code by SMS. Always answers ok.' })
  @ZodResponse({ status: 200, type: OkDto })
  async requestOtp(@Body() dto: OtpRequestDto) {
    await this.auth.requestOtp(dto.phone);
    return OK;
  }

  @Public()
  @StrictLimit()
  @Action()
  @Post('otp/verify')
  @ApiOperation({ summary: 'Log in with the SMS code' })
  @ZodResponse({ status: 200, type: AuthResultDto })
  async verifyOtp(
    @Body() dto: OtpVerifyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('user-agent') agent?: string,
  ) {
    return this.reply(req, res, await this.auth.verifyOtp(dto, agent));
  }

  @Public()
  @StrictLimit(60)
  @Action()
  @Post('refresh')
  @ApiOperation({ summary: 'Get a new access token. Mobile also gets a new refresh token.' })
  @ZodResponse({ status: 200, type: AuthResultDto })
  async refresh(
    @Body() dto: RefreshDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const web = isWeb(req);
    // The cookie is only read with the X-Client header, which other sites cannot send.
    const token = web ? (req.cookies as Record<string, string>)[COOKIE] : dto.refreshToken;
    try {
      return this.reply(req, res, await this.sessions.refresh(token, web));
    } catch (e) {
      if (web) res.clearCookie(COOKIE, cookieOptions);
      throw e;
    }
  }

  @ApiBearerAuth()
  @Action()
  @Post('logout')
  @ZodResponse({ status: 200, type: OkDto })
  async logout(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revoke(user.sessionId);
    res.clearCookie(COOKIE, cookieOptions);
    return OK;
  }

  @ApiBearerAuth()
  @Action()
  @Post('logout-all')
  @ApiOperation({ summary: 'Log out on every device' })
  @ZodResponse({ status: 200, type: OkDto })
  async logoutAll(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revokeAll(user.id);
    res.clearCookie(COOKIE, cookieOptions);
    return OK;
  }

  @ApiBearerAuth()
  @StrictLimit()
  @Action()
  @Post('phone/send-code')
  @ZodResponse({ status: 200, type: OkDto })
  async sendPhoneCode(@CurrentUser() user: AuthUser) {
    await this.auth.sendPhoneCode(user);
    return OK;
  }

  @ApiBearerAuth()
  @StrictLimit()
  @Action()
  @Post('phone/verify')
  @ZodResponse({ status: 200, type: MeDto })
  verifyPhone(@CurrentUser() user: AuthUser, @Body() dto: VerifyCodeDto) {
    return this.auth.verifyPhone(user, dto.code);
  }

  @ApiBearerAuth()
  @StrictLimit()
  @Action()
  @Post('email/send-code')
  @ZodResponse({ status: 200, type: OkDto })
  async sendEmailCode(@CurrentUser() user: AuthUser) {
    await this.auth.sendEmailCode(user);
    return OK;
  }

  @ApiBearerAuth()
  @StrictLimit()
  @Action()
  @Post('email/verify')
  @ZodResponse({ status: 200, type: MeDto })
  verifyEmail(@CurrentUser() user: AuthUser, @Body() dto: VerifyCodeDto) {
    return this.auth.verifyEmail(user, dto.code);
  }

  @Public()
  @StrictLimit()
  @Action()
  @Post('password/forgot')
  @ApiOperation({ summary: 'Send a reset code to a phone or confirmed email. Always answers ok.' })
  @ZodResponse({ status: 200, type: OkDto })
  async forgot(@Body() dto: ForgotPasswordDto) {
    await this.auth.forgotPassword(dto.identifier);
    return OK;
  }

  @Public()
  @StrictLimit()
  @Action()
  @Post('password/reset')
  @ZodResponse({ status: 200, type: OkDto })
  async reset(@Body() dto: ResetPasswordDto) {
    await this.auth.resetPassword(dto);
    return OK;
  }
}
