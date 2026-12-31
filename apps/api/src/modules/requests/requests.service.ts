import { Injectable } from '@nestjs/common';
import type { RequestStatus } from '@ezitutor/contracts';
import { paginate } from '../../common/dto.js';
import { AppError, isUniqueViolation, notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { NotificationsService } from '../../providers/notifications.service.js';
import { PUBLIC_WHERE } from '../tutors/tutor.mapper.js';
import { TutorsService } from '../tutors/tutors.service.js';
import { requestInclude, statusNow, toParentView, toTutorView } from './request.mapper.js';
import type { CreateContactRequestDto, RequestListQueryDto } from './requests.dto.js';

const DAY_MS = 86_400_000;
const EXPIRES_DAYS = 14;
const MAX_PER_DAY = 10;

function statusWhere(status?: RequestStatus): Prisma.ContactRequestWhereInput {
  const now = new Date();
  if (status === 'PENDING') return { status, expiresAt: { gt: now } };
  if (status === 'EXPIRED')
    return { OR: [{ status }, { status: 'PENDING', expiresAt: { lte: now } }] };
  return status ? { status } : {};
}

@Injectable()
export class RequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tutors: TutorsService,
    private readonly notifications: NotificationsService,
  ) {}

  /* ---------- Parent ---------- */

  async create(parentId: string, dto: CreateContactRequestDto) {
    const parent = await this.prisma.user.findUniqueOrThrow({ where: { id: parentId } });
    if (!parent.phoneVerifiedAt)
      throw new AppError('PHONE_NOT_VERIFIED', 'Confirm your phone number first');

    const tutor = await this.prisma.tutorProfile.findFirst({
      where: { id: dto.tutorId, ...PUBLIC_WHERE },
      select: {
        userId: true,
        modes: true,
        offerings: { where: { subjectId: dto.subjectId, classLevelId: dto.classLevelId } },
      },
    });
    if (!tutor) throw notFound('Tutor');
    if (!tutor.offerings.length)
      throw new AppError('SUBJECT_NOT_OFFERED', 'This tutor does not teach that subject and class');
    if (!tutor.modes.includes(dto.mode))
      throw new AppError('MODE_NOT_OFFERED', 'This tutor does not teach in that way');

    const today = await this.prisma.contactRequest.count({
      where: { parentId, createdAt: { gt: new Date(Date.now() - DAY_MS) } },
    });
    if (today >= MAX_PER_DAY)
      throw new AppError('REQUEST_LIMIT', `You can send up to ${MAX_PER_DAY} requests a day`);

    try {
      const { shareContact, demoPreferredAt, ...rest } = dto;
      const row = await this.prisma.$transaction(async (tx) => {
        await tx.contactRequest.updateMany({
          where: {
            parentId,
            tutorId: dto.tutorId,
            status: 'PENDING',
            expiresAt: { lte: new Date() },
          },
          data: { status: 'EXPIRED' },
        });
        return tx.contactRequest.create({
          data: {
            ...rest,
            parentId,
            demoPreferredAt: demoPreferredAt ? new Date(demoPreferredAt) : null,
            shareContactOverride: shareContact,
            expiresAt: new Date(Date.now() + EXPIRES_DAYS * DAY_MS),
          },
          include: requestInclude,
        });
      });
      this.notifications.notify(tutor.userId, 'requestReceived');
      return toParentView(row, this.tutors.photoUrl);
    } catch (e) {
      if (isUniqueViolation(e))
        throw new AppError('REQUEST_ALREADY_PENDING', 'You already sent this tutor a request');
      throw e;
    }
  }

  listForParent(parentId: string, q: RequestListQueryDto) {
    const where = { parentId, ...statusWhere(q.status) };
    return this.list(q, where, (r) => toParentView(r, this.tutors.photoUrl));
  }

  async getForParent(parentId: string, id: string) {
    const row = await this.prisma.contactRequest.findFirst({
      where: { id, parentId },
      include: requestInclude,
    });
    if (!row) throw notFound('Request');
    return toParentView(row, this.tutors.photoUrl);
  }

  async setSharing(parentId: string, id: string, shareContact: boolean | null) {
    const { count } = await this.prisma.contactRequest.updateMany({
      where: { id, parentId },
      data: { shareContactOverride: shareContact },
    });
    if (!count) throw notFound('Request');
    return this.getForParent(parentId, id);
  }

  async cancel(parentId: string, id: string) {
    await this.move({ id, parentId }, 'CANCELLED');
    return this.getForParent(parentId, id);
  }

  /* ---------- Tutor ---------- */

  listForTutor(userId: string, q: RequestListQueryDto) {
    return this.list(q, { tutor: { userId }, ...statusWhere(q.status) }, toTutorView);
  }

  async respond(userId: string, id: string, status: 'ACCEPTED' | 'DECLINED') {
    if (status === 'ACCEPTED') {
      const tutor = await this.prisma.tutorProfile.findUniqueOrThrow({
        where: { userId },
        select: { status: true, user: { select: { phoneVerifiedAt: true } } },
      });
      if (tutor.status !== 'APPROVED') throw new AppError('FORBIDDEN', 'Your profile is not live');
      if (!tutor.user.phoneVerifiedAt)
        throw new AppError('PHONE_NOT_VERIFIED', 'Confirm your phone number first');
    }
    await this.move({ id, tutor: { userId } }, status);
    const row = await this.prisma.contactRequest.findUniqueOrThrow({
      where: { id },
      include: requestInclude,
    });
    this.notifications.notify(
      row.parentId,
      status === 'ACCEPTED' ? 'requestAccepted' : 'requestDeclined',
    );
    return toTutorView(row);
  }

  /* ---------- Shared ---------- */

  /** Only a waiting request can change, and only once, even with two clicks at the same time. */
  private async move(where: Prisma.ContactRequestWhereInput, status: RequestStatus) {
    const { count } = await this.prisma.contactRequest.updateMany({
      where: { ...where, status: 'PENDING', expiresAt: { gt: new Date() } },
      data: { status, respondedAt: new Date() },
    });
    if (count) return;
    const row = await this.prisma.contactRequest.findFirst({ where });
    if (!row) throw notFound('Request');
    throw new AppError('REQUEST_NOT_PENDING', 'This request was already answered or closed', {
      details: { status: statusNow(row) },
    });
  }

  private list<R>(
    q: RequestListQueryDto,
    where: Prisma.ContactRequestWhereInput,
    map: (row: Prisma.ContactRequestGetPayload<{ include: typeof requestInclude }>) => R,
  ) {
    return paginate(
      q,
      () => this.prisma.contactRequest.count({ where }),
      (page) =>
        this.prisma.contactRequest.findMany({
          where,
          include: requestInclude,
          orderBy: { createdAt: 'desc' },
          ...page,
        }),
      map,
    );
  }
}
