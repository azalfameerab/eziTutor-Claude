import { Injectable } from '@nestjs/common';
import { MAX_FILE_BYTES, type FilePurpose } from '@ezitutor/contracts';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { AppError, notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import type { File } from '../../generated/prisma/client.js';
import { StorageProvider } from '../../providers/storage.js';
import type { UploadUrlDto } from './files.dto.js';

const SIGNATURES: Record<string, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
  'image/webp': (b) =>
    b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  'application/pdf': (b) => b.toString('latin1', 0, 5) === '%PDF-',
};

@Injectable()
export class FilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageProvider,
  ) {}

  async createUpload(ownerId: string, dto: UploadUrlDto) {
    const key = `${dto.purpose === 'PROFILE_PHOTO' ? 'photos' : 'documents'}/${randomUUID()}`;
    const { url, headers } = await this.storage.uploadUrl(key, dto.mime, dto.size);
    const file = await this.prisma.file.create({
      data: { ownerId, purpose: dto.purpose, key, mime: dto.mime, size: dto.size },
    });
    return { fileId: file.id, uploadUrl: url, headers };
  }

  /** Checks what was really uploaded. Photos are re-encoded, which also removes GPS data. */
  async complete(ownerId: string, id: string) {
    const file = await this.prisma.file.findFirst({ where: { id, ownerId } });
    if (!file) throw notFound('File');
    if (file.readyAt) return;
    const invalid = new AppError('FILE_INVALID', 'This file could not be read. Try another one.');

    const size = await this.storage.privateSize(file.key);
    if (!size || size > MAX_FILE_BYTES) throw invalid;
    const data = await this.storage.readPrivate(file.key);
    if (!SIGNATURES[file.mime]?.(data)) throw invalid;

    let publicKey: string | undefined;
    if (file.purpose === 'PROFILE_PHOTO') {
      const photo = await sharp(data)
        .rotate()
        .resize(640, 640, { fit: 'cover', position: 'attention' })
        .webp({ quality: 82 })
        .toBuffer()
        .catch(() => {
          throw invalid;
        });
      publicKey = `photos/${randomUUID()}.webp`;
      await this.storage.putPublic(publicKey, photo, 'image/webp');
      await this.storage.deletePrivate(file.key);
    }
    await this.prisma.file.update({
      where: { id },
      data: { readyAt: new Date(), size, publicKey },
    });
  }

  /** Finds a finished upload that belongs to this user, or throws. */
  async requireOwn(ownerId: string, id: string, purpose: FilePurpose) {
    const file = await this.prisma.file.findFirst({
      where: { id, ownerId, purpose, readyAt: { not: null } },
    });
    if (!file) throw new AppError('FILE_INVALID', 'Upload the file first');
    return file;
  }

  async remove(files: File[]) {
    for (const file of files) {
      await this.storage.deletePrivate(file.key);
      if (file.publicKey) await this.storage.deletePublic(file.publicKey);
    }
    await this.prisma.file.deleteMany({ where: { id: { in: files.map((f) => f.id) } } });
  }

  photoUrl(photo: { publicKey: string | null } | null) {
    return photo?.publicKey ? this.storage.publicUrl(photo.publicKey) : null;
  }
}
