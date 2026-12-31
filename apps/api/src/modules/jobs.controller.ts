import { Controller, Get, Headers } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../common/auth.js';
import { safeEqual } from '../common/crypto.js';
import { AppError } from '../common/errors.js';
import { config } from '../config.js';
import { JobsService } from './jobs.service.js';

/** For hosts without a permanent process, where the timers in JobsService do not run. */
@ApiExcludeController()
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  /** Vercel Cron sends "Bearer <CRON_SECRET>". */
  @Public()
  @Get('daily')
  async daily(@Headers('authorization') authorization = '') {
    if (!config.CRON_SECRET || !safeEqual(authorization, `Bearer ${config.CRON_SECRET}`))
      throw new AppError('NOT_FOUND', 'Not found');
    await this.jobs.expireRequests();
    await this.jobs.cleanUp();
    return { ok: true };
  }
}
