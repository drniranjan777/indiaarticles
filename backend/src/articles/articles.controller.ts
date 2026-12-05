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
import { ArticlesService } from './articles.service';
import { UpdateArticleStatusDto } from './dto/update-article-status.dto';
import { UpdateTranslationDto } from './dto/update-translation.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

const EDITORIAL = [
  RoleName.SUPER_ADMIN,
  RoleName.ADMIN,
  RoleName.EDITOR,
  RoleName.REVIEWER,
] as const;

@ApiTags('articles')
@ApiBearerAuth()
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articles: ArticlesService) {}

  @Get()
  @Roles(...EDITORIAL)
  @ApiOperation({ summary: 'List articles (filter by status/category/search).' })
  list(
    @Query('status') status?: string,
    @Query('categoryId') categoryId?: string,
    @Query('q') q?: string,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
  ) {
    return this.articles.list({
      status,
      categoryId,
      q,
      take: take ? parseInt(take, 10) : undefined,
      skip: skip ? parseInt(skip, 10) : undefined,
    });
  }

  @Get('seo/overview')
  @Roles(...EDITORIAL)
  @ApiOperation({ summary: 'SEO completeness across translations.' })
  seoOverview() {
    return this.articles.seoOverview();
  }

  @Get('translations/coverage')
  @Roles(...EDITORIAL)
  @ApiOperation({ summary: 'Translation coverage matrix per article.' })
  translationCoverage() {
    return this.articles.translationCoverage();
  }

  @Get(':id')
  @Roles(...EDITORIAL)
  @ApiOperation({ summary: 'Get an article with all translations and sources.' })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.articles.get(id);
  }

  @Patch(':id/status')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR)
  @ApiOperation({ summary: 'Change article status (publish/unpublish/archive…).' })
  updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateArticleStatusDto) {
    return this.articles.updateStatus(id, dto.status);
  }

  @Put(':id/translations/:locale')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR)
  @ApiOperation({ summary: 'Create or update a translation (content, SEO, publish flag).' })
  updateTranslation(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('locale') locale: string,
    @Body() dto: UpdateTranslationDto,
  ) {
    return this.articles.updateTranslation(id, locale, dto);
  }

  @Delete(':id')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Soft-delete (archive) an article.' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.articles.remove(id);
  }
}
