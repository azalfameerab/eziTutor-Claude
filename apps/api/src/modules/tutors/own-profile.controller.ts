import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from '@ezitutor/nest-addons';
import { CurrentUser, Roles, type AuthUser } from '../../common/auth.js';
import { Action } from '../../common/dto.js';
import { OwnProfileService } from './own-profile.service.js';
import {
  CreateDocumentDto,
  OwnTutorProfileDto,
  SetAvailabilityDto,
  SetLanguagesDto,
  SetOfferingsDto,
  TutorDocumentDto,
  TutorPrivateDto,
  UpdateTutorPrivateDto,
  UpdateTutorProfileDto,
} from './tutors.dto.js';

@ApiTags('Tutor dashboard')
@ApiBearerAuth()
@Roles('TUTOR')
@Controller('tutor')
export class OwnProfileController {
  constructor(private readonly profile: OwnProfileService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Own profile with completion and changes waiting for review' })
  @ZodResponse({ status: 200, type: OwnTutorProfileDto })
  async get(@CurrentUser() user: AuthUser) {
    return this.profile.get(await this.profile.idFor(user.id));
  }

  @Patch('profile')
  @ApiOperation({
    summary: 'Update the profile',
    description:
      'On a live profile, changes to name, photoFileId, intro, qualification and institution wait for an admin.',
  })
  @ZodResponse({ status: 200, type: OwnTutorProfileDto })
  async update(@CurrentUser() user: AuthUser, @Body() dto: UpdateTutorProfileDto) {
    return this.profile.update(user.id, await this.profile.idFor(user.id), dto);
  }

  @Put('profile/offerings')
  @ZodResponse({ status: 200, type: OwnTutorProfileDto })
  async offerings(@CurrentUser() user: AuthUser, @Body() dto: SetOfferingsDto) {
    return this.profile.setOfferings(await this.profile.idFor(user.id), dto);
  }

  @Put('profile/availability')
  @ZodResponse({ status: 200, type: OwnTutorProfileDto })
  async availability(@CurrentUser() user: AuthUser, @Body() dto: SetAvailabilityDto) {
    return this.profile.setAvailability(await this.profile.idFor(user.id), dto);
  }

  @Put('profile/languages')
  @ZodResponse({ status: 200, type: OwnTutorProfileDto })
  async languages(@CurrentUser() user: AuthUser, @Body() dto: SetLanguagesDto) {
    return this.profile.setLanguages(await this.profile.idFor(user.id), dto);
  }

  @Action()
  @Post('profile/submit')
  @ApiOperation({ summary: 'Send a complete profile to the admins' })
  @ZodResponse({ status: 200, type: OwnTutorProfileDto })
  async submit(@CurrentUser() user: AuthUser) {
    return this.profile.submit(await this.profile.idFor(user.id));
  }

  @Get('private')
  @ApiOperation({ summary: 'Private details. Only the tutor and admins can read them.' })
  @ZodResponse({ status: 200, type: TutorPrivateDto })
  async getPrivate(@CurrentUser() user: AuthUser) {
    return this.profile.getPrivate(await this.profile.idFor(user.id));
  }

  @Patch('private')
  @ZodResponse({ status: 200, type: TutorPrivateDto })
  async updatePrivate(@CurrentUser() user: AuthUser, @Body() dto: UpdateTutorPrivateDto) {
    return this.profile.updatePrivate(await this.profile.idFor(user.id), dto);
  }

  @Get('documents')
  @ZodResponse({ status: 200, type: [TutorDocumentDto] })
  async documents(@CurrentUser() user: AuthUser) {
    return this.profile.listDocuments(await this.profile.idFor(user.id));
  }

  @Post('documents')
  @ZodResponse({ status: 201, type: [TutorDocumentDto] })
  async addDocument(@CurrentUser() user: AuthUser, @Body() dto: CreateDocumentDto) {
    return this.profile.addDocument(user.id, await this.profile.idFor(user.id), dto);
  }

  @Delete('documents/:id')
  @ZodResponse({ status: 200, type: [TutorDocumentDto] })
  async removeDocument(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.profile.removeDocument(await this.profile.idFor(user.id), id);
  }
}
