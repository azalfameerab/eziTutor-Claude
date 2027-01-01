import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from '@ezitutor/nest-addons';
import { CurrentUser, Roles, type AuthUser } from '../../common/auth.js';
import { Action } from '../../common/dto.js';
import { StrictLimit } from '../../common/throttle.js';
import {
  CreateContactRequestDto,
  ParentRequestDto,
  ParentRequestPageDto,
  RequestListQueryDto,
  TutorRequestDto,
  TutorRequestPageDto,
  UpdateContactSharingDto,
} from './requests.dto.js';
import { RequestsService } from './requests.service.js';

@ApiTags('Contact requests (parent)')
@ApiBearerAuth()
@Roles('PARENT')
@Controller('parent/requests')
export class ParentRequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  @ZodResponse({ status: 200, type: ParentRequestPageDto })
  list(@CurrentUser() user: AuthUser, @Query() q: RequestListQueryDto) {
    return this.requests.listForParent(user.id, q);
  }

  @StrictLimit()
  @Post()
  @ApiOperation({
    summary: 'Ask a tutor to get in touch',
    description: 'shareContact: true or false for this request only, null to follow the setting.',
  })
  @ZodResponse({ status: 201, type: ParentRequestDto })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateContactRequestDto) {
    return this.requests.create(user.id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'tutorPhone is null until the tutor accepts' })
  @ZodResponse({ status: 200, type: ParentRequestDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.requests.getForParent(user.id, id);
  }

  @Patch(':id/contact-sharing')
  @ZodResponse({ status: 200, type: ParentRequestDto })
  setSharing(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateContactSharingDto,
  ) {
    return this.requests.setSharing(user.id, id, dto.shareContact);
  }

  @Action()
  @Post(':id/cancel')
  @ZodResponse({ status: 200, type: ParentRequestDto })
  cancel(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.requests.cancel(user.id, id);
  }
}

@ApiTags('Contact requests (tutor)')
@ApiBearerAuth()
@Roles('TUTOR')
@Controller('tutor/requests')
export class TutorRequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  @ApiOperation({ summary: 'parentContact is null unless the parent is sharing it' })
  @ZodResponse({ status: 200, type: TutorRequestPageDto })
  list(@CurrentUser() user: AuthUser, @Query() q: RequestListQueryDto) {
    return this.requests.listForTutor(user.id, q);
  }

  @Action()
  @Post(':id/accept')
  @ApiOperation({ summary: 'Accept and share your phone number with this parent' })
  @ZodResponse({ status: 200, type: TutorRequestDto })
  accept(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.requests.respond(user.id, id, 'ACCEPTED');
  }

  @Action()
  @Post(':id/decline')
  @ZodResponse({ status: 200, type: TutorRequestDto })
  decline(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.requests.respond(user.id, id, 'DECLINED');
  }
}
