import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { pageQuery, parentSettingsSchema, updateParentSettingsSchema } from '@ezitutor/contracts';
import { createZodDto, ZodResponse } from '@ezitutor/nest-addons';
import { CurrentUser, Roles, type AuthUser } from '../../common/auth.js';
import { OK, OkDto, paginate } from '../../common/dto.js';
import { notFound } from '../../common/errors.js';
import { PrismaService } from '../../common/prisma.service.js';
import { cardSelect, PUBLIC_WHERE, toCard } from '../tutors/tutor.mapper.js';
import { TutorPageDto } from '../tutors/tutors.dto.js';
import { TutorsService } from '../tutors/tutors.service.js';

class PageQueryDto extends createZodDto(pageQuery) {}
class ParentSettingsDto extends createZodDto(parentSettingsSchema) {}
class UpdateParentSettingsDto extends createZodDto(updateParentSettingsSchema) {}

@ApiTags('Parent dashboard')
@ApiBearerAuth()
@Roles('PARENT')
@Controller('parent')
export class ParentsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tutors: TutorsService,
  ) {}

  @Get('settings')
  @ZodResponse({ status: 200, type: ParentSettingsDto })
  settings(@CurrentUser() user: AuthUser) {
    return this.prisma.parentProfile.findUniqueOrThrow({ where: { userId: user.id } });
  }

  @Patch('settings')
  @ApiOperation({
    summary: 'Turn "Show my contact info to tutors" on or off',
    description: 'Also applies at once to earlier requests that follow this setting.',
  })
  @ZodResponse({ status: 200, type: ParentSettingsDto })
  updateSettings(@CurrentUser() user: AuthUser, @Body() dto: UpdateParentSettingsDto) {
    return this.prisma.parentProfile.update({ where: { userId: user.id }, data: dto });
  }

  @Get('saved-tutors')
  @ZodResponse({ status: 200, type: TutorPageDto })
  saved(@CurrentUser() user: AuthUser, @Query() q: PageQueryDto) {
    const where = { parentId: user.id, tutor: PUBLIC_WHERE };
    return paginate(
      q,
      () => this.prisma.savedTutor.count({ where }),
      (page) =>
        this.prisma.savedTutor.findMany({
          where,
          select: { tutor: { select: cardSelect } },
          orderBy: { createdAt: 'desc' },
          ...page,
        }),
      (row) => toCard(row.tutor, this.tutors.photoUrl),
    );
  }

  @Put('saved-tutors/:tutorId')
  @ZodResponse({ status: 200, type: OkDto })
  async save(@CurrentUser() user: AuthUser, @Param('tutorId', ParseUUIDPipe) tutorId: string) {
    if (!(await this.prisma.tutorProfile.findFirst({ where: { id: tutorId, ...PUBLIC_WHERE } })))
      throw notFound('Tutor');
    const key = { parentId: user.id, tutorId };
    await this.prisma.savedTutor.createMany({ data: [key], skipDuplicates: true });
    return OK;
  }

  @Delete('saved-tutors/:tutorId')
  @ZodResponse({ status: 200, type: OkDto })
  async unsave(@CurrentUser() user: AuthUser, @Param('tutorId', ParseUUIDPipe) tutorId: string) {
    await this.prisma.savedTutor.deleteMany({ where: { parentId: user.id, tutorId } });
    return OK;
  }
}
