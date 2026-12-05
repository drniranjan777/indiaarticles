import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PublicContentService } from './public-content.service';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('public')
@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly content: PublicContentService) {}

  @Get('home')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120')
  @ApiOperation({ summary: 'Aggregated homepage payload (hero, featured, trending, by category).' })
  home(@Query('locale') locale = 'en') {
    return this.content.home(locale);
  }

  @Get('articles')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120')
  @ApiOperation({ summary: 'List published articles for a locale, optionally by category.' })
  list(@Query('locale') locale = 'en', @Query('category') category?: string) {
    return this.content.list(locale, category);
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
