import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../../common/auth.js';
import { PrismaService } from '../../common/prisma.service.js';
import { SkipThrottle } from '../../common/throttle.js';

@ApiExcludeController()
@SkipThrottle({ default: true, account: true })
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { ok: true };
  }
}
