import { Controller, Get } from '@nestjs/common';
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
}
