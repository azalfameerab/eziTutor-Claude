import { Body, Controller, Delete, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from '@ezitutor/nest-addons';
import { CurrentUser, type AuthUser } from '../../common/auth.js';
import { OK, OkDto } from '../../common/dto.js';
import { StrictLimit } from '../../common/throttle.js';
import { MeDto, UpdateMeDto } from '../auth/auth.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ZodResponse({ status: 200, type: MeDto })
  me(@CurrentUser() user: AuthUser) {
    return this.users.me(user.id);
  }

  @StrictLimit(20)
  @Patch()
  @ApiOperation({ summary: 'A changed phone or email must be confirmed again' })
  @ZodResponse({ status: 200, type: MeDto })
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateMeDto) {
    return this.users.update(user.id, dto);
  }

  @Delete()
  @ApiOperation({ summary: 'Delete the account and its personal data' })
  @ZodResponse({ status: 200, type: OkDto })
  async remove(@CurrentUser() user: AuthUser) {
    await this.users.remove(user);
    return OK;
  }
}
