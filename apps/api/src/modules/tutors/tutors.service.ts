import { Injectable } from '@nestjs/common';
import type { PublicTutor, TutorSort } from '@ezitutor/contracts';
import { paginate } from '../../common/dto.js';
import { notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { FilesService } from '../files/files.service.js';
import { cardSelect, PUBLIC_WHERE, publicSelect, toCard, toPublic } from './tutor.mapper.js';
import type { TutorSearchDto } from './tutors.dto.js';

const ORDER: Record<TutorSort, Prisma.TutorProfileOrderByWithRelationInput[]> = {
  recommended: [
    { verifiedAt: { sort: 'asc', nulls: 'last' } },
    { ratingAvg: { sort: 'desc', nulls: 'last' } },
    { experienceYears: 'desc' },
  ],
  fee: [{ feeMin: 'asc' }],
  experience: [{ experienceYears: 'desc' }],
  newest: [{ approvedAt: 'desc' }],
};

/** Everything visitors can see. */
@Injectable()
export class TutorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
  ) {}

  readonly photoUrl = (photo: { publicKey: string | null } | null) => this.files.photoUrl(photo);

  search(q: TutorSearchDto) {
    const where: Prisma.TutorProfileWhereInput = {
      ...PUBLIC_WHERE,
      ...(q.city && { city: { slug: q.city } }),
      ...(q.area && { area: { slug: q.area } }),
      ...(q.mode && { modes: { has: q.mode } }),
      ...(q.gender && { gender: q.gender }),
      ...(q.minExperience && { experienceYears: { gte: q.minExperience } }),
      // Ranges overlap: a tutor asking 8,000-12,000 matches a budget of up to 10,000.
      ...(q.feeMax !== undefined && { feeMin: { lte: q.feeMax } }),
      ...(q.feeMin !== undefined && { feeMax: { gte: q.feeMin } }),
      // Both must match on the same offering, for example Maths for O Level.
      ...((q.subject || q.classLevel) && {
        offerings: {
          some: {
            ...(q.subject && { subject: { slug: q.subject } }),
            ...(q.classLevel && { classLevel: { slug: q.classLevel } }),
          },
        },
      }),
    };
    return paginate(
      q,
      () => this.prisma.tutorProfile.count({ where }),
      (page) =>
        this.prisma.tutorProfile.findMany({
          where,
          select: cardSelect,
          orderBy: [...ORDER[q.sort], { id: 'asc' }],
          ...page,
        }),
      (row) => toCard(row, this.photoUrl),
    );
  }

  async bySlug(slug: string): Promise<PublicTutor> {
    const row = await this.prisma.tutorProfile.findFirst({
      where: { slug, ...PUBLIC_WHERE },
      select: publicSelect,
    });
    if (!row) throw notFound('Tutor');
    return toPublic(row, this.photoUrl);
  }
}
