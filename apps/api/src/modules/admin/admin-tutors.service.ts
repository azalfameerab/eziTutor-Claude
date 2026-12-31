import { Injectable } from '@nestjs/common';
import type { AdminTutorDetail, PendingChanges, ReviewStatus } from '@ezitutor/contracts';
import { AuditService } from '../../common/audit.service.js';
import { decrypt } from '../../common/crypto.js';
import { iso, isoOrNull, paginate } from '../../common/dto.js';
import { AppError, notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { NotificationsService } from '../../providers/notifications.service.js';
import { StorageProvider } from '../../providers/storage.js';
import { lockProfile, OwnProfileService } from '../tutors/own-profile.service.js';
import { completionOf, ownSelect } from '../tutors/tutor.mapper.js';
import type { AdminTutorQueryDto } from './admin.dto.js';

const DOCUMENT_URL_SECONDS = 120;
export const WAITING_WHERE = {
  user: { status: 'ACTIVE' },
  OR: [
    { status: 'PENDING' },
    { status: 'APPROVED', pendingChanges: { not: Prisma.DbNull } },
    { status: { in: ['PENDING', 'APPROVED'] }, documents: { some: { status: 'PENDING' } } },
  ],
} satisfies Prisma.TutorProfileWhereInput;

@Injectable()
export class AdminTutorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profiles: OwnProfileService,
    private readonly storage: StorageProvider,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  list(q: AdminTutorQueryDto) {
    const where: Prisma.TutorProfileWhereInput = {
      AND: [
        q.waiting ? WAITING_WHERE : { user: { status: { not: 'DELETED' } } },
        q.status ? { status: q.status } : {},
        q.q
          ? {
              OR: [
                { name: { contains: q.q, mode: 'insensitive' } },
                { user: { phone: { contains: q.q } } },
                { user: { email: { contains: q.q, mode: 'insensitive' } } },
              ],
            }
          : {},
      ],
    };
    return paginate(
      q,
      () => this.prisma.tutorProfile.count({ where }),
      (page) =>
        this.prisma.tutorProfile.findMany({
          where,
          include: {
            city: true,
            _count: { select: { documents: { where: { status: 'PENDING' } } } },
          },
          orderBy: [{ submittedAt: { sort: 'asc', nulls: 'last' } }, { id: 'desc' }],
          ...page,
        }),
      (t) => ({
        id: t.id,
        name: t.name,
        city: t.city?.nameEn ?? null,
        status: t.status,
        verified: !!t.verifiedAt,
        hasPendingChanges: t.pendingChanges !== null,
        documentsWaiting: t._count.documents,
        submittedAt: isoOrNull(t.submittedAt),
      }),
    );
  }

  /** Shows an ID number, so every view is logged. */
  async view(adminId: string, id: string) {
    const detail = await this.detail(id);
    await this.audit.log(adminId, 'tutor.view', 'tutor', id);
    return detail;
  }

  private async detail(id: string): Promise<AdminTutorDetail> {
    const row = await this.prisma.tutorProfile.findUnique({
      where: { id },
      select: {
        ...ownSelect,
        user: true,
        private: true,
        documents: { include: { file: true }, orderBy: { createdAt: 'desc' } },
        _count: { select: { reports: { where: { status: 'OPEN' } } } },
      },
    });
    if (!row) throw notFound('Tutor');
    const hash = row.private?.cnicHash;
    return {
      profile: await this.profiles.toOwn(row),
      userId: row.userId,
      accountStatus: row.user.status,
      phone: row.user.phone,
      phoneVerified: !!row.user.phoneVerifiedAt,
      email: row.user.email,
      fullAddress: row.private?.fullAddress ?? null,
      cnic: row.private?.cnicEncrypted ? decrypt(row.private.cnicEncrypted) : null,
      duplicateCnic:
        !!hash &&
        (await this.prisma.tutorPrivate.count({
          where: { cnicHash: hash, tutorId: { not: id } },
        })) > 0,
      documents: row.documents.map((d) => ({
        id: d.id,
        type: d.type,
        status: d.status,
        note: d.note,
        mime: d.file.mime,
        createdAt: iso(d.createdAt),
      })),
      openReports: row._count.reports,
      revision: iso(row.updatedAt),
    };
  }

  private async change(
    id: string,
    run: (
      tx: Prisma.TransactionClient,
      profile: Awaited<ReturnType<typeof lockProfile>>,
    ) => Promise<void>,
  ) {
    if (!(await this.prisma.tutorProfile.findUnique({ where: { id }, select: { id: true } })))
      throw notFound('Tutor');
    await this.prisma.$transaction(async (tx) => run(tx, await lockProfile(tx, id)));
    return this.detail(id);
  }

  /** Publishes a new profile, applies waiting changes, or brings back a suspended profile. */
  async approve(adminId: string, id: string, revision: string) {
    let userId = '';
    const detail = await this.change(id, async (tx, p) => {
      if (iso(p.updatedAt) !== revision)
        throw new AppError('PROFILE_CHANGED', 'The tutor changed this profile. Check it again.');
      if (p.status === 'DRAFT' || p.status === 'REJECTED')
        throw new AppError('CONFLICT', 'The tutor has not sent this profile yet');
      const row = await tx.tutorProfile.findUniqueOrThrow({
        where: { id },
        select: { ...ownSelect, user: true },
      });
      if (row.user.status !== 'ACTIVE')
        throw new AppError('CONFLICT', 'This account is not active');
      if (!completionOf(row).canSubmit)
        throw new AppError('PROFILE_INCOMPLETE', 'This profile is not complete');

      const pending = (p.pendingChanges ?? {}) as PendingChanges;
      const educationChanged = 'qualification' in pending || 'institution' in pending;
      await tx.tutorProfile.update({
        where: { id },
        data: {
          ...pending,
          status: 'APPROVED',
          approvedAt: p.approvedAt ?? new Date(),
          pendingChanges: Prisma.DbNull,
          submittedAt: null,
          rejectionReason: null,
          // The badge was given for the old qualification.
          ...(educationChanged && { verifiedAt: null }),
        },
      });
      await this.audit.log(
        adminId,
        'tutor.approve',
        'tutor',
        id,
        { fields: Object.keys(pending) },
        tx,
      );
      userId = p.userId;
    });
    this.notifications.notify(userId, 'profileApproved');
    return detail;
  }

  /** Sends a new profile back, or drops waiting changes while the live profile stays. */
  async reject(adminId: string, id: string, reason: string) {
    let userId = '';
    const detail = await this.change(id, async (tx, p) => {
      if (p.status !== 'PENDING' && !p.pendingChanges)
        throw new AppError('CONFLICT', 'Nothing is waiting for review');
      await tx.tutorProfile.update({
        where: { id },
        data: {
          ...(p.status === 'PENDING' && { status: 'REJECTED' }),
          pendingChanges: Prisma.DbNull,
          submittedAt: null,
          rejectionReason: reason,
        },
      });
      await this.audit.log(adminId, 'tutor.reject', 'tutor', id, { reason }, tx);
      userId = p.userId;
    });
    this.notifications.notify(userId, 'profileRejected');
    return detail;
  }

  suspend(adminId: string, id: string, reason: string) {
    return this.change(id, async (tx) => {
      await tx.tutorProfile.update({
        where: { id },
        data: { status: 'SUSPENDED', rejectionReason: reason },
      });
      await this.audit.log(adminId, 'tutor.suspend', 'tutor', id, { reason }, tx);
    });
  }

  /** The Verified badge needs an ID and a degree that an admin has checked. */
  verify(adminId: string, id: string) {
    return this.change(id, async (tx) => {
      if (!(await this.hasCheckedDocuments(tx, id)))
        throw new AppError('DOCUMENTS_NOT_CHECKED', 'Approve an ID and a degree document first');
      await tx.tutorProfile.update({ where: { id }, data: { verifiedAt: new Date() } });
      await this.audit.log(adminId, 'tutor.verify', 'tutor', id, undefined, tx);
    });
  }

  unverify(adminId: string, id: string) {
    return this.change(id, async (tx) => {
      await tx.tutorProfile.update({ where: { id }, data: { verifiedAt: null } });
      await this.audit.log(adminId, 'tutor.unverify', 'tutor', id, undefined, tx);
    });
  }

  async documentUrl(adminId: string, id: string) {
    const doc = await this.prisma.tutorDocument.findUnique({
      where: { id },
      include: { file: true },
    });
    if (!doc) throw notFound('Document');
    await this.audit.log(adminId, 'document.view', 'document', id, { tutorId: doc.tutorId });
    return {
      url: await this.storage.readUrl(doc.file.key, doc.file.mime, DOCUMENT_URL_SECONDS),
      expiresIn: DOCUMENT_URL_SECONDS,
    };
  }

  async reviewDocument(
    adminId: string,
    id: string,
    status: Exclude<ReviewStatus, 'PENDING'>,
    note?: string,
  ) {
    const doc = await this.prisma.tutorDocument.findUnique({ where: { id } });
    if (!doc) throw notFound('Document');
    return this.change(doc.tutorId, async (tx) => {
      await tx.tutorDocument.update({
        where: { id },
        data: { status, note: note ?? null, reviewedBy: adminId, reviewedAt: new Date() },
      });
      if (!(await this.hasCheckedDocuments(tx, doc.tutorId)))
        await tx.tutorProfile.updateMany({
          where: { id: doc.tutorId, verifiedAt: { not: null } },
          data: { verifiedAt: null },
        });
      const action = status === 'APPROVED' ? 'document.approve' : 'document.reject';
      await this.audit.log(adminId, action, 'document', id, { tutorId: doc.tutorId }, tx);
    });
  }

  private async hasCheckedDocuments(tx: Prisma.TransactionClient, tutorId: string) {
    const docs = await tx.tutorDocument.findMany({ where: { tutorId, status: 'APPROVED' } });
    return docs.some((d) => d.type === 'ID_FRONT') && docs.some((d) => d.type === 'DEGREE');
  }
}
