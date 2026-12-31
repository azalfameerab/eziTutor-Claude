import { Injectable } from '@nestjs/common';
import { AppError, notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import { PUBLIC_WHERE } from '../tutors/tutor.mapper.js';
import type { CreateReportDto } from '../tutors/tutors.dto.js';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(reporterId: string, tutorId: string, dto: CreateReportDto) {
    const tutor = await this.prisma.tutorProfile.findFirst({
      // A parent may also report a tutor they dealt with after the profile was hidden.
      where: { id: tutorId, OR: [PUBLIC_WHERE, { requests: { some: { parentId: reporterId } } }] },
      select: { userId: true },
    });
    if (!tutor) throw notFound('Tutor');
    if (tutor.userId === reporterId)
      throw new AppError('FORBIDDEN', 'You cannot report your own profile');
    if (await this.prisma.report.findFirst({ where: { reporterId, tutorId, status: 'OPEN' } }))
      throw new AppError('ALREADY_REPORTED', 'You already reported this profile');
    await this.prisma.report.create({ data: { reporterId, tutorId, ...dto } });
  }
}
