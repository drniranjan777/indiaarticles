import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PublicContentService } from './public-content.service';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('public')
@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly content: PublicContentService) {}

  @Get('articles')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120')
  @ApiOperation({ summary: 'List published articles for a locale.' })
  list(@Query('locale') locale = 'en') {
    return this.content.list(locale);
  }

  @Get('articles/:locale/:slug')
  @Header('Cache-Control', 'public, max-age=300, stale-while-revalidate=600')
  @ApiOperation({ summary: 'Get one published article with SEO + structured data.' })
  bySlug(@Param('locale') locale: string, @Param('slug') slug: string) {
    return this.content.bySlug(locale, slug);
  }

  @Get('sitemap')
  @Header('Cache-Control', 'public, max-age=600')
  @ApiOperation({ summary: 'Published slugs per locale for sitemap generation.' })
  sitemap() {
    return this.content.sitemap();
  }
}
