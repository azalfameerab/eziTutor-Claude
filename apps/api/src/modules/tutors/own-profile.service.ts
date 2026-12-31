import { Injectable } from '@nestjs/common';
import type {
  OwnTutorProfile,
  PendingChanges,
  TutorDocument,
  TutorPrivate,
} from '@ezitutor/contracts';
import { splitReviewedFields } from '@ezitutor/core';
import { cnicHash, decrypt, encrypt } from '../../common/crypto.js';
import { iso } from '../../common/dto.js';
import { AppError, invalidField, isUniqueViolation, notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { FilesService } from '../files/files.service.js';
import { ownSelect, toOwn, type OwnRow } from './tutor.mapper.js';
import type {
  CreateDocumentDto,
  SetAvailabilityDto,
  SetLanguagesDto,
  SetOfferingsDto,
  UpdateTutorPrivateDto,
  UpdateTutorProfileDto,
} from './tutors.dto.js';

const MAX_DOCUMENTS = 10;

/** Locks the profile row, so a tutor's edit and an admin's decision cannot cross. */
export async function lockProfile(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT 1 FROM tutor_profiles WHERE id = ${id}::uuid FOR UPDATE`;
  return tx.tutorProfile.findUniqueOrThrow({ where: { id } });
}

/** What a tutor can read and change about their own profile. */
@Injectable()
export class OwnProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
  ) {}

  async idFor(userId: string): Promise<string> {
    const row = await this.prisma.tutorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!row) throw notFound('Profile');
    return row.id;
  }

  async get(tutorId: string): Promise<OwnTutorProfile> {
    return this.toOwn(
      await this.prisma.tutorProfile.findUniqueOrThrow({
        where: { id: tutorId },
        select: ownSelect,
      }),
    );
  }

  async toOwn(row: OwnRow): Promise<OwnTutorProfile> {
    const pendingPhotoId = (row.pendingChanges as PendingChanges | null)?.photoFileId;
    const photo = pendingPhotoId
      ? await this.prisma.file.findUnique({ where: { id: pendingPhotoId } })
      : null;
    return toOwn(row, (p) => this.files.photoUrl(p), this.files.photoUrl(photo));
  }

  async update(userId: string, tutorId: string, dto: UpdateTutorProfileDto) {
    if (dto.photoFileId) await this.files.requireOwn(userId, dto.photoFileId, 'PROFILE_PHOTO');
    if (dto.areaId) {
      const area = await this.prisma.area.findFirst({
        where: { id: dto.areaId, cityId: dto.cityId, isActive: true, city: { isActive: true } },
      });
      if (!area) throw invalidField('areaId', 'invalid');
    }

    await this.prisma.$transaction(async (tx) => {
      const live = await lockProfile(tx, tutorId);
      const { reviewed, direct } = splitReviewedFields(dto);
      const changed = Object.fromEntries(
        Object.entries(reviewed).filter(([k, v]) => live[k as keyof typeof live] !== v),
      );

      if (live.status !== 'APPROVED') {
        // Nothing is public yet, so everything is saved straight away.
        const educationChanged = 'qualification' in changed || 'institution' in changed;
        await tx.tutorProfile.update({
          where: { id: tutorId },
          data: { ...direct, ...changed, ...(educationChanged && { verifiedAt: null }) },
        });
        return;
      }

      // Live profile: reviewed fields wait for an admin. A field set back to its live value is dropped.
      const pending: Record<string, unknown> = { ...(live.pendingChanges as object | null) };
      for (const key of Object.keys(reviewed)) {
        if (key in changed) pending[key] = changed[key];
        else delete pending[key];
      }
      const hasPending = Object.keys(pending).length > 0;
      const touched = Object.keys(reviewed).length > 0;
      await tx.tutorProfile.update({
        where: { id: tutorId },
        data: {
          ...direct,
          ...(touched && {
            pendingChanges: hasPending ? (pending as Prisma.InputJsonObject) : Prisma.DbNull,
            submittedAt: hasPending ? new Date() : null,
            rejectionReason: null,
          }),
        },
      });
    });
    return this.get(tutorId);
  }

  async setOfferings(tutorId: string, dto: SetOfferingsDto) {
    const data = dto.offerings.flatMap((o) =>
      [...new Set(o.classLevelIds)].map((classLevelId) => ({
        tutorId,
        subjectId: o.subjectId,
        classLevelId,
      })),
    );
    return this.replace(tutorId, 'offerings', data.length, async (tx) => {
      await tx.tutorOffering.deleteMany({ where: { tutorId } });
      await tx.tutorOffering.createMany({ data });
    });
  }

  setAvailability(tutorId: string, dto: SetAvailabilityDto) {
    return this.replace(tutorId, 'slots', dto.slots.length, async (tx) => {
      await tx.tutorAvailability.deleteMany({ where: { tutorId } });
      await tx.tutorAvailability.createMany({ data: dto.slots.map((s) => ({ ...s, tutorId })) });
    });
  }

  setLanguages(tutorId: string, dto: SetLanguagesDto) {
    const ids = [...new Set(dto.languageIds)];
    return this.replace(tutorId, 'languageIds', ids.length, async (tx) => {
      await tx.tutorLanguage.deleteMany({ where: { tutorId } });
      await tx.tutorLanguage.createMany({
        data: ids.map((languageId) => ({ tutorId, languageId })),
      });
    });
  }

  private async replace(
    tutorId: string,
    field: string,
    count: number,
    write: (tx: Prisma.TransactionClient) => Promise<void>,
  ) {
    try {
      await this.prisma.$transaction(async (tx) => {
        const { status } = await lockProfile(tx, tutorId);
        // A live profile must stay complete.
        if (count === 0 && (status === 'APPROVED' || status === 'PENDING'))
          throw invalidField(field, 'required');
        await write(tx);
        await tx.tutorProfile.update({ where: { id: tutorId }, data: { updatedAt: new Date() } });
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003')
        throw invalidField(field, 'invalid');
      throw e;
    }
    return this.get(tutorId);
  }

  async submit(tutorId: string) {
    await this.prisma.$transaction(async (tx) => {
      const { status } = await lockProfile(tx, tutorId);
      if (status !== 'DRAFT' && status !== 'REJECTED')
        throw new AppError('CONFLICT', 'This profile was already sent');
      const profile = await this.toOwn(
        await tx.tutorProfile.findUniqueOrThrow({ where: { id: tutorId }, select: ownSelect }),
      );
      if (!profile.completion.canSubmit)
        throw new AppError('PROFILE_INCOMPLETE', 'Finish your profile first', {
          details: profile.completion.items.filter((i) => i.required && !i.done).map((i) => i.key),
        });
      await tx.tutorProfile.update({
        where: { id: tutorId },
        data: { status: 'PENDING', submittedAt: new Date(), rejectionReason: null },
      });
    });
    return this.get(tutorId);
  }

  /* ---------- Private details ---------- */

  async getPrivate(tutorId: string): Promise<TutorPrivate> {
    const row = await this.prisma.tutorPrivate.findUnique({ where: { tutorId } });
    return {
      fullAddress: row?.fullAddress ?? null,
      cnicMasked: row?.cnicEncrypted ? `*********${decrypt(row.cnicEncrypted).slice(-4)}` : null,
    };
  }

  async updatePrivate(tutorId: string, dto: UpdateTutorPrivateDto): Promise<TutorPrivate> {
    const data = {
      fullAddress: dto.fullAddress,
      ...(dto.cnic && { cnicEncrypted: encrypt(dto.cnic), cnicHash: cnicHash(dto.cnic) }),
    };
    await this.prisma.$transaction(async (tx) => {
      const old = await tx.tutorPrivate.findUnique({ where: { tutorId } });
      await tx.tutorPrivate.upsert({
        where: { tutorId },
        create: { tutorId, ...data },
        update: data,
      });
      // The badge was given for the old ID number.
      if (dto.cnic && old?.cnicHash && old.cnicHash !== data.cnicHash)
        await tx.tutorProfile.update({ where: { id: tutorId }, data: { verifiedAt: null } });
    });
    return this.getPrivate(tutorId);
  }

  async listDocuments(tutorId: string): Promise<TutorDocument[]> {
    const rows = await this.prisma.tutorDocument.findMany({
      where: { tutorId },
      include: { file: { select: { mime: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((d) => ({
      id: d.id,
      type: d.type,
      status: d.status,
      note: d.note,
      mime: d.file.mime,
      createdAt: iso(d.createdAt),
    }));
  }

  async addDocument(userId: string, tutorId: string, dto: CreateDocumentDto) {
    await this.files.requireOwn(userId, dto.fileId, 'TUTOR_DOCUMENT');
    if ((await this.prisma.tutorDocument.count({ where: { tutorId } })) >= MAX_DOCUMENTS)
      throw new AppError('CONFLICT', `You can add up to ${MAX_DOCUMENTS} documents`);
    try {
      await this.prisma.tutorDocument.create({ data: { ...dto, tutorId } });
    } catch (e) {
      if (isUniqueViolation(e)) throw new AppError('CONFLICT', 'This file was already added');
      throw e;
    }
    return this.listDocuments(tutorId);
  }

  async removeDocument(tutorId: string, id: string) {
    const doc = await this.prisma.tutorDocument.findFirst({
      where: { id, tutorId },
      include: { file: true },
    });
    if (!doc) throw notFound('Document');
    const { count } = await this.prisma.tutorDocument.deleteMany({
      where: { id, status: { not: 'APPROVED' } },
    });
    if (!count) throw new AppError('CONFLICT', 'A checked document cannot be deleted');
    await this.files.remove([doc.file]);
    return this.listDocuments(tutorId);
  }
}
