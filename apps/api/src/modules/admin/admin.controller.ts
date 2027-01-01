import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  type PipeTransform,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { CatalogType } from '@ezitutor/contracts';
import { ZodResponse } from '@ezitutor/nest-addons';
import { AuditService } from '../../common/audit.service.js';
import { CurrentUser, Roles, type AuthUser } from '../../common/auth.js';
import { Action, OK, OkDto } from '../../common/dto.js';
import { notFound } from '../../common/errors.js';
import {
  AdminCatalogItemDto,
  CreateCatalogItemDto,
  UpdateCatalogItemDto,
} from '../catalog/catalog.dto.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { AdminTutorsService } from './admin-tutors.service.js';
import {
  AdminMessagePageDto,
  AdminPageQueryDto,
  AdminReportPageDto,
  AdminReportQueryDto,
  AdminStatsDto,
  AdminTutorDetailDto,
  AdminTutorPageDto,
  AdminTutorQueryDto,
  AdminUserPageDto,
  AdminUserQueryDto,
  ApproveTutorDto,
  AuditLogPageDto,
  DocumentUrlDto,
  ReasonDto,
  UpdateMessageDto,
  UpdateReportDto,
  UpdateUserStatusDto,
} from './admin.dto.js';
import { AdminService } from './admin.service.js';

class CatalogTypePipe implements PipeTransform<string, CatalogType> {
  transform(value: string) {
    const parsed = CatalogType.safeParse(value);
    if (!parsed.success) throw notFound('List');
    return parsed.data;
  }
}

@ApiTags('Admin')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly tutors: AdminTutorsService,
    private readonly catalog: CatalogService,
    private readonly audit: AuditService,
  ) {}

  @Get('stats')
  @ZodResponse({ status: 200, type: AdminStatsDto })
  stats() {
    return this.admin.stats();
  }

  /* ---------- Tutors ---------- */

  @Get('tutors')
  @ApiOperation({ summary: 'Use waiting=true for everything that needs a check' })
  @ZodResponse({ status: 200, type: AdminTutorPageDto })
  listTutors(@Query() q: AdminTutorQueryDto) {
    return this.tutors.list(q);
  }

  @Get('tutors/:id')
  @ZodResponse({ status: 200, type: AdminTutorDetailDto })
  tutor(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tutors.view(admin.id, id);
  }

  @Action()
  @Post('tutors/:id/approve')
  @ZodResponse({ status: 200, type: AdminTutorDetailDto })
  approve(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApproveTutorDto,
  ) {
    return this.tutors.approve(admin.id, id, dto.revision);
  }

  @Action()
  @Post('tutors/:id/reject')
  @ZodResponse({ status: 200, type: AdminTutorDetailDto })
  reject(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.tutors.reject(admin.id, id, dto.reason);
  }

  @Action()
  @Post('tutors/:id/suspend')
  @ZodResponse({ status: 200, type: AdminTutorDetailDto })
  suspend(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.tutors.suspend(admin.id, id, dto.reason);
  }

  @Action()
  @Post('tutors/:id/verify')
  @ZodResponse({ status: 200, type: AdminTutorDetailDto })
  verify(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tutors.verify(admin.id, id);
  }

  @Action()
  @Post('tutors/:id/unverify')
  @ZodResponse({ status: 200, type: AdminTutorDetailDto })
  unverify(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tutors.unverify(admin.id, id);
  }

  /* ---------- Documents ---------- */

  @Get('documents/:id/url')
  @ApiOperation({ summary: 'Two-minute link to a private document. Each use is logged.' })
  @ZodResponse({ status: 200, type: DocumentUrlDto })
  documentUrl(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tutors.documentUrl(admin.id, id);
  }

  @Action()
  @Post('documents/:id/approve')
  @ZodResponse({ status: 200, type: AdminTutorDetailDto })
  approveDocument(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tutors.reviewDocument(admin.id, id, 'APPROVED');
  }

  @Action()
  @Post('documents/:id/reject')
  @ZodResponse({ status: 200, type: AdminTutorDetailDto })
  rejectDocument(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.tutors.reviewDocument(admin.id, id, 'REJECTED', dto.reason);
  }

  /* ---------- Reports, users, messages, log ---------- */

  @Get('reports')
  @ZodResponse({ status: 200, type: AdminReportPageDto })
  reports(@Query() q: AdminReportQueryDto) {
    return this.admin.reports(q);
  }

  @Patch('reports/:id')
  @ZodResponse({ status: 200, type: OkDto })
  async updateReport(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReportDto,
  ) {
    await this.admin.updateReport(admin.id, id, dto);
    return OK;
  }

  @Get('users')
  @ZodResponse({ status: 200, type: AdminUserPageDto })
  users(@Query() q: AdminUserQueryDto) {
    return this.admin.users(q);
  }

  @Patch('users/:id/status')
  @ZodResponse({ status: 200, type: OkDto })
  async updateUser(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    await this.admin.updateUserStatus(admin.id, id, dto);
    return OK;
  }

  @Get('contact-messages')
  @ZodResponse({ status: 200, type: AdminMessagePageDto })
  messages(@Query() q: AdminPageQueryDto) {
    return this.admin.messages(q);
  }

  @Patch('contact-messages/:id')
  @ZodResponse({ status: 200, type: OkDto })
  async updateMessage(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMessageDto) {
    await this.admin.updateMessage(id, dto.handled);
    return OK;
  }

  @Get('audit-logs')
  @ZodResponse({ status: 200, type: AuditLogPageDto })
  auditLogs(@Query() q: AdminPageQueryDto) {
    return this.admin.auditLogs(q);
  }

  /* ---------- Lists ---------- */

  @Get('catalog/:type')
  @ApiParam({ name: 'type', enum: CatalogType.options })
  @ZodResponse({ status: 200, type: [AdminCatalogItemDto] })
  listCatalog(@Param('type', CatalogTypePipe) type: CatalogType) {
    return this.catalog.adminList(type);
  }

  @Post('catalog/:type')
  @ApiParam({ name: 'type', enum: CatalogType.options })
  @ZodResponse({ status: 201, type: AdminCatalogItemDto })
  async createItem(
    @CurrentUser() admin: AuthUser,
    @Param('type', CatalogTypePipe) type: CatalogType,
    @Body() dto: CreateCatalogItemDto,
  ) {
    const item = await this.catalog.create(type, dto);
    await this.audit.log(admin.id, 'catalog.create', type, item.id, { name: item.nameEn });
    return item;
  }

  @Patch('catalog/:type/:id')
  @ApiParam({ name: 'type', enum: CatalogType.options })
  @ZodResponse({ status: 200, type: AdminCatalogItemDto })
  async updateItem(
    @CurrentUser() admin: AuthUser,
    @Param('type', CatalogTypePipe) type: CatalogType,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCatalogItemDto,
  ) {
    const item = await this.catalog.update(type, id, dto);
    await this.audit.log(admin.id, 'catalog.update', type, id, { name: item.nameEn });
    return item;
  }

  @Delete('catalog/:type/:id')
  @ApiParam({ name: 'type', enum: CatalogType.options })
  @ZodResponse({ status: 200, type: OkDto })
  async removeItem(
    @CurrentUser() admin: AuthUser,
    @Param('type', CatalogTypePipe) type: CatalogType,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.catalog.remove(type, id);
    await this.audit.log(admin.id, 'catalog.delete', type, id);
    return OK;
  }
}
