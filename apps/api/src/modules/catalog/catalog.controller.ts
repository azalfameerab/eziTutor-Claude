import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from '@ezitutor/nest-addons';
import { Public } from '../../common/auth.js';
import { AreaDto, AreasQueryDto, CatalogItemDto } from './catalog.dto.js';
import { CatalogService } from './catalog.service.js';

@ApiTags('Catalog')
@Public()
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('cities')
  @ZodResponse({ status: 200, type: [CatalogItemDto] })
  cities() {
    return this.catalog.list('cities');
  }

  @Get('areas')
  @ZodResponse({ status: 200, type: [AreaDto] })
  areas(@Query() q: AreasQueryDto) {
    return this.catalog.areas(q.city);
  }

  @Get('subjects')
  @ZodResponse({ status: 200, type: [CatalogItemDto] })
  subjects() {
    return this.catalog.list('subjects');
  }

  @Get('class-levels')
  @ZodResponse({ status: 200, type: [CatalogItemDto] })
  classLevels() {
    return this.catalog.list('class-levels');
  }

  @Get('languages')
  @ZodResponse({ status: 200, type: [CatalogItemDto] })
  languages() {
    return this.catalog.list('languages');
  }
}
