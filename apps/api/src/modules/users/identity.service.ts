import { Injectable } from '@nestjs/common';
import { AppError } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import type { User } from '../../generated/prisma/client.js';

export const findByIdentifier = (prisma: PrismaService, identifier: string): Promise<User | null> =>
  prisma.user.findUnique({
    where: identifier.includes('@') ? { email: identifier } : { phone: identifier },
  });

@Injectable()
export class IdentityService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Makes sure a phone or email is free. An email that its holder never confirmed is
   * released, so nobody can block an address they do not own.
   */
  async claim(input: { phone?: string; email?: string | null }, userId?: string) {
    if (input.phone) {
      const other = await this.prisma.user.findUnique({ where: { phone: input.phone } });
      if (other && other.id !== userId)
        throw new AppError('PHONE_TAKEN', 'This phone number already has an account', {
          fields: { phone: 'phoneTaken' },
        });
    }
    if (input.email) {
      const other = await this.prisma.user.findUnique({ where: { email: input.email } });
      if (other && other.id !== userId) {
        if (other.emailVerifiedAt || other.role === 'ADMIN')
          throw new AppError('EMAIL_TAKEN', 'This email already has an account', {
            fields: { email: 'emailTaken' },
          });
        await this.prisma.user.updateMany({
          where: { id: other.id, emailVerifiedAt: null },
          data: { email: null },
        });
      }
    }
  }
}
