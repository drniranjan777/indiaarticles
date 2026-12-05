import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.ANALYST)
  @ApiOperation({ summary: 'Aggregated platform metrics (content, AI cost, quality, runs).' })
  overview() {
    return this.analytics.overview();
  }

  @Get('dashboard')
  @Roles(
    RoleName.SUPER_ADMIN,
    RoleName.ADMIN,
    RoleName.EDITOR,
    RoleName.FINANCIAL_EDITOR,
    RoleName.REVIEWER,
    RoleName.ANALYST,
  )
  @ApiOperation({ summary: 'Admin dashboard aggregate (stats, AI status, categories, recent).' })
  dashboard() {
    return this.analytics.dashboard();
  }

  @Get('ai-usage')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.ANALYST)
  @ApiOperation({ summary: 'AI/API token spend and cost, by agent/model, with daily trend.' })
  aiUsage(@Query('days') days?: string) {
    return this.analytics.aiUsage(days ? parseInt(days, 10) : undefined);
  }
}
