import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { PendingChanges } from '@ezitutor/contracts';
import { PrismaService } from '../common/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { FilesService } from './files/files.service.js';

const DAY_MS = 86_400_000;

/** Safe to run on several API instances at once. */
@Injectable()
export class JobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async expireRequests() {
    await this.prisma.contactRequest.updateMany({
      where: { status: 'PENDING', expiresAt: { lte: new Date() } },
      data: { status: 'EXPIRED' },
    });
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanUp() {
    const dayAgo = new Date(Date.now() - DAY_MS);
    await this.prisma.verificationCode.deleteMany({ where: { expiresAt: { lt: dayAgo } } });
    await this.prisma.session.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: dayAgo } },
          { revokedAt: { lt: new Date(Date.now() - 30 * DAY_MS) } },
        ],
      },
    });
    await this.removeUnusedFiles(dayAgo);
  }

  /** Uploads that were never attached, and photos that were replaced. */
  private async removeUnusedFiles(before: Date) {
    const waiting = await this.prisma.tutorProfile.findMany({
      where: { pendingChanges: { not: Prisma.DbNull } },
      select: { pendingChanges: true },
    });
    const inReview = waiting.flatMap(
      (w) => (w.pendingChanges as PendingChanges | null)?.photoFileId ?? [],
    );
    const unused = await this.prisma.file.findMany({
      where: {
        createdAt: { lt: before },
        photoOf: { none: {} },
        document: null,
        id: { notIn: inReview },
      },
      take: 500,
    });
    await this.files.remove(unused);
  }
}
