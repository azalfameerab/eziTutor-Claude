import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Global, Injectable, Module } from '@nestjs/common';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { keyedHash, safeEqual } from '../common/crypto.js';
import { AppError } from '../common/errors.js';
import { API_PREFIX, config } from '../config.js';

const UPLOAD_SECONDS = 10 * 60;

export abstract class StorageProvider {
  /** A short-lived URL for one upload into private storage. */
  abstract uploadUrl(
    key: string,
    mime: string,
    size: number,
  ): Promise<{ url: string; headers: Record<string, string> }>;
  /** Size in bytes, or null when nothing was uploaded. */
  abstract privateSize(key: string): Promise<number | null>;
  abstract readPrivate(key: string): Promise<Buffer>;
  /** A short-lived URL to read one private file. */
  abstract readUrl(key: string, mime: string, seconds: number): Promise<string>;
  abstract deletePrivate(key: string): Promise<void>;
  abstract putPublic(key: string, data: Buffer, mime: string): Promise<void>;
  abstract deletePublic(key: string): Promise<void>;
  abstract publicUrl(key: string): string;
}

@Injectable()
export class S3Storage extends StorageProvider {
  private readonly s3 = new S3Client({
    region: config.S3_REGION,
    endpoint: config.S3_ENDPOINT,
    forcePathStyle: !!config.S3_ENDPOINT,
    // Extra checksums break browser uploads on several S3-compatible services.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    ...(config.S3_ACCESS_KEY_ID &&
      config.S3_SECRET_ACCESS_KEY && {
        credentials: {
          accessKeyId: config.S3_ACCESS_KEY_ID,
          secretAccessKey: config.S3_SECRET_ACCESS_KEY,
        },
      }),
  });
  private readonly private = config.S3_PRIVATE_BUCKET!;
  private readonly public = config.S3_PUBLIC_BUCKET!;

  async uploadUrl(key: string, mime: string, size: number) {
    const url = await getSignedUrl(
      this.s3,
      new PutObjectCommand({
        Bucket: this.private,
        Key: key,
        ContentType: mime,
        ContentLength: size,
      }),
      {
        expiresIn: UPLOAD_SECONDS,
        signableHeaders: new Set(['content-type', 'content-length', 'host']),
      },
    );
    return { url, headers: { 'Content-Type': mime } };
  }
  async privateSize(key: string) {
    try {
      const head = await this.s3.send(new HeadObjectCommand({ Bucket: this.private, Key: key }));
      return head.ContentLength ?? null;
    } catch (e) {
      if ((e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404)
        return null;
      throw e;
    }
  }
  async readPrivate(key: string) {
    const res = await this.s3.send(new GetObjectCommand({ Bucket: this.private, Key: key }));
    return Buffer.from(await res.Body!.transformToByteArray());
  }
  readUrl(key: string, mime: string, seconds: number) {
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: this.private,
        Key: key,
        ResponseContentType: mime,
        ResponseContentDisposition: 'inline',
        ResponseCacheControl: 'private, no-store',
      }),
      { expiresIn: seconds },
    );
  }
  async deletePrivate(key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.private, Key: key }));
  }
  async putPublic(key: string, data: Buffer, mime: string) {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.public,
        Key: key,
        Body: data,
        ContentType: mime,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
  }
  async deletePublic(key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.public, Key: key }));
  }
  publicUrl(key: string) {
    return `${config.S3_PUBLIC_URL!.replace(/\/$/, '')}/${key}`;
  }
}

/** Files on disk with signed URLs. Development and tests only: config.ts blocks it in production. */
@Injectable()
export class LocalStorage extends StorageProvider {
  private readonly root = resolve('.storage');

  private path(area: 'private' | 'public', key: string) {
    const base = resolve(this.root, area);
    const full = resolve(base, key);
    if (!full.startsWith(base + sep)) throw new Error('Bad file key');
    return full;
  }
  private signed(action: 'put' | 'get', key: string, mime: string, seconds: number) {
    const expires = String(Math.floor(Date.now() / 1000) + seconds);
    const sig = keyedHash(`file:${action}:${key}:${mime}:${expires}`);
    const q = new URLSearchParams({ key, mime, expires, sig });
    return `${config.API_URL}/${API_PREFIX}/local-files?${q}`;
  }
  isValid(action: 'put' | 'get', q: Record<string, string | undefined>) {
    return (
      Number(q.expires) > Date.now() / 1000 &&
      safeEqual(q.sig ?? '', keyedHash(`file:${action}:${q.key}:${q.mime}:${q.expires}`))
    );
  }
  private async write(path: string, data: Buffer) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }

  async uploadUrl(key: string, mime: string) {
    return {
      url: this.signed('put', key, mime, UPLOAD_SECONDS),
      headers: { 'Content-Type': mime },
    };
  }
  putPrivate(key: string, data: Buffer) {
    return this.write(this.path('private', key), data);
  }
  privateSize(key: string) {
    return stat(this.path('private', key)).then(
      (s) => s.size,
      () => null,
    );
  }
  readPrivate(key: string) {
    return readFile(this.path('private', key));
  }
  async readUrl(key: string, mime: string, seconds: number) {
    return this.signed('get', key, mime, seconds);
  }
  deletePrivate(key: string) {
    return rm(this.path('private', key), { force: true });
  }
  putPublic(key: string, data: Buffer) {
    return this.write(this.path('public', key), data);
  }
  readPublic(key: string) {
    return readFile(this.path('public', key));
  }
  deletePublic(key: string) {
    return rm(this.path('public', key), { force: true });
  }
  publicUrl(key: string) {
    return `${config.API_URL}/${API_PREFIX}/local-files/public/${key}`;
  }
}

/** Trial mode without a storage service: every upload gets a clear answer. */
@Injectable()
export class NoStorage extends StorageProvider {
  private off(): never {
    throw new AppError('UPLOADS_OFF', 'Uploads are off on this trial site');
  }
  uploadUrl = async () => this.off();
  privateSize = async () => this.off();
  readPrivate = async () => this.off();
  readUrl = async () => this.off();
  putPublic = async () => this.off();
  deletePrivate = async () => undefined;
  deletePublic = async () => undefined;
  publicUrl = () => '';
}

const drivers = { s3: S3Storage, local: LocalStorage, off: NoStorage };

@Global()
@Module({
  providers: [
    {
      provide: StorageProvider,
      useClass: drivers[config.STORAGE_DRIVER],
    },
  ],
  exports: [StorageProvider],
})
export class StorageModule {}
