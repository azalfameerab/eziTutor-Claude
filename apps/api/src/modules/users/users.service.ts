import { Injectable } from '@nestjs/common';
import type { Me } from '@ezitutor/contracts';
import type { AuthUser } from '../../common/auth.js';
import { AppError, isUniqueViolation } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { UpdateMeDto } from '../auth/auth.dto.js';
import { FilesService } from '../files/files.service.js';
import { IdentityService } from './identity.service.js';
import { toMe } from './me.mapper.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identity: IdentityService,
    private readonly files: FilesService,
  ) {}

  async me(id: string): Promise<Me> {
    return toMe(await this.prisma.user.findUniqueOrThrow({ where: { id } }));
  }

  /** A new phone or email starts unconfirmed, so it is not shared until confirmed. */
  async update(id: string, dto: UpdateMeDto): Promise<Me> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id } });
    const phone = dto.phone !== undefined && dto.phone !== user.phone ? dto.phone : undefined;
    const email = dto.email !== undefined && dto.email !== user.email ? dto.email : undefined;
    await this.identity.claim({ phone, email }, id);
    try {
      return toMe(
        await this.prisma.user.update({
          where: { id },
          data: {
            name: dto.name,
            locale: dto.locale,
            ...(phone !== undefined && { phone, phoneVerifiedAt: null }),
            ...(email !== undefined && { email, emailVerifiedAt: null }),
          },
        }),
      );
    } catch (e) {
      if (isUniqueViolation(e))
        throw new AppError('CONFLICT', 'This phone number or email already has an account');
      throw e;
    }
  }

  /** Removes personal data and files. Empty rows stay so reports and history still make sense. */
  async remove(auth: AuthUser) {
    if (auth.role === 'ADMIN') throw new AppError('FORBIDDEN', 'Admins cannot delete themselves');
    const files = await this.prisma.file.findMany({ where: { ownerId: auth.id } });
    await this.prisma.$transaction(async (tx) => {
      const tutor = await tx.tutorProfile.findUnique({ where: { userId: auth.id } });
      if (tutor) {
        await tx.tutorDocument.deleteMany({ where: { tutorId: tutor.id } });
        await tx.tutorPrivate.deleteMany({ where: { tutorId: tutor.id } });
        await tx.savedTutor.deleteMany({ where: { tutorId: tutor.id } });
        await tx.tutorProfile.update({
          where: { id: tutor.id },
          data: {
            status: 'SUSPENDED',
            name: 'Deleted account',
            slug: `deleted-${tutor.id}`,
            photoFileId: null,
            intro: null,
            institution: null,
            pendingChanges: Prisma.DbNull,
            submittedAt: null,
            verifiedAt: null,
          },
        });
      }
      await tx.contactRequest.updateMany({
        where: { status: 'PENDING', OR: [{ parentId: auth.id }, { tutor: { userId: auth.id } }] },
        data: { status: 'CANCELLED' },
      });
      await tx.contactRequest.updateMany({ where: { parentId: auth.id }, data: { message: null } });
      await tx.savedTutor.deleteMany({ where: { parentId: auth.id } });
      await tx.session.deleteMany({ where: { userId: auth.id } });
      await tx.user.update({
        where: { id: auth.id },
        data: {
          status: 'DELETED',
          name: 'Deleted account',
          phone: null,
          phoneVerifiedAt: null,
          email: null,
          emailVerifiedAt: null,
          passwordHash: null,
        },
      });
    });
    await this.files.remove(files);
  }
}
