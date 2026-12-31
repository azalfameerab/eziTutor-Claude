import { Global, Injectable, Module } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(
    actorId: string,
    action: string,
    targetType: string,
    targetId: string,
    details?: Prisma.InputJsonValue,
    db: Pick<Prisma.TransactionClient, 'auditLog'> = this.prisma,
  ) {
    await db.auditLog.create({ data: { actorId, action, targetType, targetId, details } });
  }
}

@Global()
@Module({ providers: [AuditService], exports: [AuditService] })
export class AuditModule {}
