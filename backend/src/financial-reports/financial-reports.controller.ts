import { Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FinancialReportService } from './report.service';
import { FinancialReportRepository } from './repository/financial-report.repository';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

@ApiTags('financial-reports')
@ApiBearerAuth()
@Controller('markets')
export class FinancialReportsController {
  constructor(
    private readonly reports: FinancialReportService,
    private readonly repo: FinancialReportRepository,
  ) {}

  @Post('reports/generate')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.FINANCIAL_EDITOR)
  @ApiOperation({ summary: 'Generate market reports for the default indices (validated).' })
  generate() {
    return this.reports.generate();
  }

  @Get('reports')
  @Roles(
    RoleName.SUPER_ADMIN,
    RoleName.ADMIN,
    RoleName.FINANCIAL_EDITOR,
    RoleName.EDITOR,
    RoleName.REVIEWER,
  )
  @ApiOperation({ summary: 'List generated financial reports (drafts + published).' })
  list() {
    return this.repo.listReports();
  }
}
