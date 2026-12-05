import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NewsSourcesService } from './news-sources.service';
import { CreateNewsSourceDto } from './dto/create-news-source.dto';
import { UpdateNewsSourceDto } from './dto/update-news-source.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

@ApiTags('news-sources')
@ApiBearerAuth()
@Controller('news-sources')
export class NewsSourcesController {
  constructor(private readonly sources: NewsSourcesService) {}

  @Get()
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR, RoleName.REVIEWER)
  @ApiOperation({ summary: 'List news sources with usage counts.' })
  list() {
    return this.sources.list();
  }

  @Post()
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Add a news source.' })
  create(@Body() dto: CreateNewsSourceDto) {
    return this.sources.create(dto);
  }

  @Patch(':id')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Update a news source.' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateNewsSourceDto) {
    return this.sources.update(id, dto);
  }

  @Delete(':id')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Delete a news source (references are detached).' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.sources.remove(id);
  }
}
