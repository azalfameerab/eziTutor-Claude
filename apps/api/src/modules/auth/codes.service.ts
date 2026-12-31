import { Injectable, Logger } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { keyedHash, safeEqual } from '../../common/crypto.js';
import { inBackground } from '../../common/background.js';
import { AppError } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import type { CodePurpose } from '../../generated/prisma/client.js';
import { EmailProvider, SmsProvider } from '../../providers/messaging.js';

const LIFETIME_MS = 10 * 60_000;
const COOLDOWN_MS = 60_000;
const PER_HOUR = 5;
const MAX_ATTEMPTS = 5;

/** Six-digit codes by SMS or email. Only a keyed hash is stored. */
@Injectable()
export class CodesService {
  private readonly logger = new Logger(CodesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sms: SmsProvider,
    private readonly email: EmailProvider,
  ) {}

  async send(target: string, purpose: CodePurpose) {
    const since = new Date(Date.now() - 60 * 60_000);
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.prisma.$transaction(async (tx) => {
      // One send at a time per target, so parallel calls cannot pass the limits.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`code:${target}`}))`;
      const recent = await tx.verificationCode.findMany({
        where: { target, createdAt: { gt: since } },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true, purpose: true },
      });
      const last = recent.find((r) => r.purpose === purpose);
      if (
        recent.length >= PER_HOUR ||
        (last && Date.now() - last.createdAt.getTime() < COOLDOWN_MS)
      )
        throw new AppError('CODE_COOLDOWN', 'Please wait before asking for another code');
      await tx.verificationCode.create({
        data: {
          target,
          purpose,
          codeHash: this.hash(target, purpose, code),
          expiresAt: new Date(Date.now() + LIFETIME_MS),
        },
      });
    });

    const text = `${code} is your eziTutor code. It works for 10 minutes. Do not share it with anyone.`;
    const sending = target.includes('@')
      ? this.email.send(target, 'Your eziTutor code', text)
      : this.sms.send(target, text);
    // Not awaited: response time must not show whether an account exists.
    inBackground(
      sending.catch((e: unknown) =>
        this.logger.error(`Could not send a ${purpose} code: ${String(e)}`),
      ),
    );
  }

  /** Throws unless the code is right. Each code works once. */
  async consume(target: string, purpose: CodePurpose, code: string) {
    const wrong = new AppError('CODE_INVALID', 'This code is wrong or has expired', {
      fields: { code: 'codeWrong' },
    });
    const latest = await this.prisma.verificationCode.findFirst({
      where: { target, purpose },
      orderBy: { createdAt: 'desc' },
    });
    if (!latest) throw wrong;
    const live = {
      id: latest.id,
      consumedAt: null,
      expiresAt: { gt: new Date() },
      attempts: { lt: MAX_ATTEMPTS },
    };
    // Count the attempt first, so parallel guesses cannot get extra tries.
    const counted = await this.prisma.verificationCode.updateMany({
      where: live,
      data: { attempts: { increment: 1 } },
    });
    if (!counted.count || !safeEqual(latest.codeHash, this.hash(target, purpose, code)))
      throw wrong;
    const used = await this.prisma.verificationCode.updateMany({
      where: { id: latest.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (!used.count) throw wrong;
  }

  private hash(target: string, purpose: CodePurpose, code: string) {
    return keyedHash(`${purpose}:${target}:${code}`);
  }
}
