import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from '@ezitutor/nest-addons';
import { CurrentUser, Public, Roles, type AuthUser } from '../../common/auth.js';
import { OK, OkDto } from '../../common/dto.js';
import { StrictLimit } from '../../common/throttle.js';
import { ReportsService } from '../reports/reports.service.js';
import { CreateReportDto, PublicTutorDto, TutorPageDto, TutorSearchDto } from './tutors.dto.js';
import { TutorsService } from './tutors.service.js';

@ApiTags('Tutors (public)')
@Controller('tutors')
export class TutorsController {
  constructor(
    private readonly tutors: TutorsService,
    private readonly reports: ReportsService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search approved tutors. Filters use catalog slugs.' })
  @ZodResponse({ status: 200, type: TutorPageDto })
  search(@Query() q: TutorSearchDto) {
    return this.tutors.search(q);
  }

  @Public()
  @Get(':slug')
  @ZodResponse({ status: 200, type: PublicTutorDto })
  bySlug(@Param('slug') slug: string) {
    return this.tutors.bySlug(slug);
  }

  @ApiBearerAuth()
  @Roles('PARENT', 'TUTOR')
  @StrictLimit(5)
  @Post(':id/reports')
  @ApiOperation({ summary: 'Report a profile to the admins' })
  @ZodResponse({ status: 201, type: OkDto })
  async report(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateReportDto,
  ) {
    await this.reports.create(user.id, id, dto);
    return OK;
  }
}
