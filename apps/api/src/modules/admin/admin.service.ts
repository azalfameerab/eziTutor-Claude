import { Injectable } from '@nestjs/common';
import type { AdminStats } from '@ezitutor/contracts';
import { AuditService } from '../../common/audit.service.js';
import { iso, paginate } from '../../common/dto.js';
import { AppError, notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { SessionsService } from '../auth/sessions.service.js';
import { PUBLIC_WHERE } from '../tutors/tutor.mapper.js';
import type {
  AdminPageQueryDto,
  AdminReportQueryDto,
  AdminUserQueryDto,
  UpdateReportDto,
  UpdateUserStatusDto,
} from './admin.dto.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sessions: SessionsService,
  ) {}

  async stats(): Promise<AdminStats> {
    const p = this.prisma;
    const active = { status: 'ACTIVE' as const };
    const [
      newProfiles,
      changes,
      documentsWaiting,
      reportsOpen,
      messagesOpen,
      tutorsLive,
      parents,
      requests,
      requestsAccepted,
    ] = await Promise.all([
      p.tutorProfile.count({ where: { status: 'PENDING', user: active } }),
      // submittedAt is only set on a live profile while changes wait
      p.tutorProfile.count({ where: { ...PUBLIC_WHERE, submittedAt: { not: null } } }),
      p.tutorDocument.count({ where: { status: 'PENDING', tutor: { user: active } } }),
      p.report.count({ where: { status: 'OPEN' } }),
      p.contactMessage.count({ where: { handledAt: null } }),
      p.tutorProfile.count({ where: PUBLIC_WHERE }),
      p.user.count({ where: { role: 'PARENT', ...active } }),
      p.contactRequest.count(),
      p.contactRequest.count({ where: { status: 'ACCEPTED' } }),
    ]);
    return {
      tutorsWaiting: newProfiles + changes,
      documentsWaiting,
      reportsOpen,
      messagesOpen,
      tutorsLive,
      parents,
      requests,
      requestsAccepted,
    };
  }

  reports(q: AdminReportQueryDto) {
    const where = q.status ? { status: q.status } : {};
    return paginate(
      q,
      () => this.prisma.report.count({ where }),
      (page) =>
        this.prisma.report.findMany({
          where,
          include: {
            tutor: { select: { id: true, name: true } },
            reporter: { select: { id: true, name: true, role: true } },
          },
          orderBy: { createdAt: 'desc' },
          ...page,
        }),
      (r) => ({ ...r, createdAt: iso(r.createdAt) }),
    );
  }

  async updateReport(adminId: string, id: string, dto: UpdateReportDto) {
    const { count } = await this.prisma.report.updateMany({
      where: { id },
      data: { ...dto, handledBy: adminId, handledAt: new Date() },
    });
    if (!count) throw notFound('Report');
    await this.audit.log(adminId, 'report.update', 'report', id, { status: dto.status });
  }

  users(q: AdminUserQueryDto) {
    const where: Prisma.UserWhereInput = {
      role: q.role,
      status: q.status ?? { not: 'DELETED' },
      ...(q.q && {
        OR: [
          { name: { contains: q.q, mode: 'insensitive' } },
          { phone: { contains: q.q } },
          { email: { contains: q.q, mode: 'insensitive' } },
        ],
      }),
    };
    return paginate(
      q,
      () => this.prisma.user.count({ where }),
      (page) => this.prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, ...page }),
      (u) => ({
        id: u.id,
        role: u.role,
        name: u.name,
        phone: u.phone,
        email: u.email,
        status: u.status,
        createdAt: iso(u.createdAt),
      }),
    );
  }

  async updateUserStatus(adminId: string, id: string, { status }: UpdateUserStatusDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.status === 'DELETED') throw notFound('User');
    if (user.role === 'ADMIN') throw new AppError('FORBIDDEN', 'Admins cannot be suspended here');
    await this.prisma.user.update({ where: { id }, data: { status } });
    if (status === 'SUSPENDED') await this.sessions.revokeAll(id);
    await this.audit.log(adminId, 'user.status', 'user', id, { status });
  }

  messages(q: AdminPageQueryDto) {
    return paginate(
      q,
      () => this.prisma.contactMessage.count(),
      (page) =>
        this.prisma.contactMessage.findMany({
          orderBy: [{ handledAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'desc' }],
          ...page,
        }),
      ({ handledAt, ...m }) => ({ ...m, handled: !!handledAt, createdAt: iso(m.createdAt) }),
    );
  }

  async updateMessage(id: string, handled: boolean) {
    const { count } = await this.prisma.contactMessage.updateMany({
      where: { id },
      data: { handledAt: handled ? new Date() : null },
    });
    if (!count) throw notFound('Message');
  }

  auditLogs(q: AdminPageQueryDto) {
    return paginate(
      q,
      () => this.prisma.auditLog.count(),
      (page) =>
        this.prisma.auditLog.findMany({
          include: { actor: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
          ...page,
        }),
      ({ actor, ...l }) => ({ ...l, actorName: actor?.name ?? null, createdAt: iso(l.createdAt) }),
    );
  }
}
