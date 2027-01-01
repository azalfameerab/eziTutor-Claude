import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeController, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MAX_FILE_BYTES } from '@ezitutor/contracts';
import type { Request, Response } from 'express';
import { ZodResponse } from '@ezitutor/nest-addons';
import { CurrentUser, Public, Roles, type AuthUser } from '../../common/auth.js';
import { Action, OK, OkDto } from '../../common/dto.js';
import { AppError, notFound } from '../../common/errors.js';
import { StrictLimit } from '../../common/throttle.js';
import { LocalStorage, StorageProvider } from '../../providers/storage.js';
import { UploadUrlDto, UploadUrlResultDto } from './files.dto.js';
import { FilesService } from './files.service.js';

@ApiTags('Files')
@ApiBearerAuth()
@Roles('TUTOR')
@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @StrictLimit(20)
  @Post('upload-url')
  @ApiOperation({ summary: 'Step 1: get a URL, then PUT the file to it with the given headers' })
  @ZodResponse({ status: 201, type: UploadUrlResultDto })
  createUpload(@CurrentUser() user: AuthUser, @Body() dto: UploadUrlDto) {
    return this.files.createUpload(user.id, dto);
  }

  @StrictLimit(20)
  @Action()
  @Post(':id/complete')
  @ApiOperation({ summary: 'Step 2: call after the PUT so the file is checked' })
  @ZodResponse({ status: 200, type: OkDto })
  async complete(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.files.complete(user.id, id);
    return OK;
  }
}

/** Stands in for S3 during development. Only registered when STORAGE_DRIVER=local. */
@ApiExcludeController()
@Public()
@Controller('local-files')
export class LocalFilesController {
  private readonly storage: LocalStorage;
  constructor(storage: StorageProvider) {
    this.storage = storage as LocalStorage;
  }

  @Put()
  async put(@Query() q: Record<string, string>, @Req() req: Request) {
    if (!this.storage.isValid('put', q) || req.headers['content-type'] !== q.mime)
      throw new AppError('FORBIDDEN', 'Bad upload link');
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > MAX_FILE_BYTES) throw new AppError('FILE_INVALID', 'File is too big');
      chunks.push(chunk);
    }
    await this.storage.putPrivate(q.key!, Buffer.concat(chunks));
    return OK;
  }

  @Get()
  async get(@Query() q: Record<string, string>, @Res() res: Response) {
    if (!this.storage.isValid('get', q)) throw new AppError('FORBIDDEN', 'Bad file link');
    res.setHeader('Cache-Control', 'private, no-store');
    res.type(q.mime!).send(await this.storage.readPrivate(q.key!));
  }

  @Get('public/photos/:name')
  async photo(@Param('name') name: string, @Res() res: Response) {
    if (!/^[0-9a-f-]+\.webp$/.test(name)) throw notFound('File');
    const data = await this.storage.readPublic(`photos/${name}`).catch(() => null);
    if (!data) throw notFound('File');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.type('image/webp').send(data);
  }
}
