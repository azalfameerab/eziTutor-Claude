import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { fieldErrors, type ApiErrorBody, type ErrorCode } from '@ezitutor/contracts';
import type { Response } from 'express';
import { ZodSerializationException, ZodValidationException } from 'nestjs-zod';
import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/client.js';

const STATUS: Partial<Record<ErrorCode, number>> = {
  VALIDATION_FAILED: 400,
  CODE_INVALID: 400,
  FILE_INVALID: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  PHONE_NOT_VERIFIED: 403,
  ACCOUNT_SUSPENDED: 403,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  CODE_COOLDOWN: 429,
  REQUEST_LIMIT: 429,
  INTERNAL: 500,
};

export class AppError extends HttpException {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly extra: Pick<ApiErrorBody, 'fields' | 'details'> = {},
  ) {
    super(message, STATUS[code] ?? 409);
  }
}

export const notFound = (what: string) => new AppError('NOT_FOUND', `${what} not found`);
export const invalidField = (field: string, message: string) =>
  new AppError('VALIDATION_FAILED', 'Some fields are not valid', { fields: { [field]: message } });

export const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Error');

  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.convert(error);
    if (res.headersSent) return;
    res.status(status).json(body);
  }

  private convert(error: unknown): { status: number; body: ApiErrorBody } {
    if (error instanceof AppError)
      return {
        status: error.getStatus(),
        body: { code: error.code, message: error.message, ...error.extra },
      };
    if (error instanceof ZodValidationException) {
      const zodError = error.getZodError();
      return {
        status: 400,
        body: {
          code: 'VALIDATION_FAILED',
          message: 'Some fields are not valid',
          fields: zodError instanceof ZodError ? fieldErrors(zodError) : undefined,
        },
      };
    }
    if (error instanceof ThrottlerException)
      return {
        status: 429,
        body: { code: 'RATE_LIMITED', message: 'Too many requests. Try again in a while.' },
      };
    if (error instanceof ZodSerializationException) {
      this.logger.error('Response did not match its contract', String(error.getZodError()));
      return { status: 500, body: { code: 'INTERNAL', message: 'Something went wrong' } };
    }
    if (error instanceof HttpException && error.getStatus() < 500) {
      const status = error.getStatus();
      const code: ErrorCode =
        status === 404
          ? 'NOT_FOUND'
          : status === 401
            ? 'UNAUTHENTICATED'
            : status === 403
              ? 'FORBIDDEN'
              : 'VALIDATION_FAILED';
      return { status, body: { code, message: error.message } };
    }
    this.logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    return { status: 500, body: { code: 'INTERNAL', message: 'Something went wrong' } };
  }
}
