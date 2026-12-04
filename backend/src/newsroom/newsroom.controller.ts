import { Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { NewsroomService } from './newsroom.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

@ApiTags('newsroom')
@ApiBearerAuth()
@Controller('newsroom')
export class NewsroomController {
  constructor(private readonly newsroom: NewsroomService) {}

  @Post('run')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({
    summary: 'Manually trigger one newsroom cycle (research → verify → write → QC → draft).',
  })
  run() {
    return this.newsroom.run();
  }

  @Get('status')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR, RoleName.REVIEWER)
  @ApiOperation({ summary: 'Provider + threshold status for the newsroom.' })
  status() {
    return this.newsroom.status();
  }

  @Get('research')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR, RoleName.REVIEWER)
  @ApiQuery({ name: 'status', required: false })
  @ApiOperation({ summary: 'List research items (optionally filtered by status).' })
  research(@Query('status') status?: string) {
    return this.newsroom.listResearch(status);
  }

  @Get('articles')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR, RoleName.REVIEWER)
  @ApiQuery({ name: 'status', required: false })
  @ApiOperation({ summary: 'List articles/drafts (optionally filtered by status).' })
  articles(@Query('status') status?: string) {
    return this.newsroom.listArticles(status);
  }

  @Get('articles/:id')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR, RoleName.REVIEWER)
  @ApiOperation({ summary: 'Get a single article with translations, sources and QC.' })
  article(@Param('id', ParseUUIDPipe) id: string) {
    return this.newsroom.getArticle(id);
  }
}
