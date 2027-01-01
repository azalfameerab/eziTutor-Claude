import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { contactMessageSchema } from '@ezitutor/contracts';
import { createZodDto, ZodResponse } from '@ezitutor/nest-addons';
import { Public } from '../../common/auth.js';
import { OK, OkDto } from '../../common/dto.js';
import { PrismaService } from '../../common/prisma.service.js';
import { StrictLimit } from '../../common/throttle.js';

export class ContactMessageDto extends createZodDto(contactMessageSchema) {}

@ApiTags('Contact page')
@Controller('contact-messages')
export class ContactMessagesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @StrictLimit(3)
  @Post()
  @ZodResponse({ status: 201, type: OkDto })
  async create(@Body() dto: ContactMessageDto) {
    await this.prisma.contactMessage.create({ data: dto });
    return OK;
  }
}
