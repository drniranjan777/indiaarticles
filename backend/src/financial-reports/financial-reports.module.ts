import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MarketsModule } from '../markets/markets.module';
import { AiProvider } from '../newsroom/provider/ai-provider';
import { createAiProvider } from '../newsroom/provider/create-provider';
import { FinancialReportsController } from './financial-reports.controller';
import { FinancialReportService } from './report.service';
import { FinancialDataSource, MarketsFinancialDataSource } from './data-source';
import { FinancialReportRepository } from './repository/financial-report.repository';
import { PrismaFinancialReportRepository } from './repository/prisma.financial-report.repository';

@Module({
  imports: [MarketsModule],
  controllers: [FinancialReportsController],
  providers: [
    {
      provide: AiProvider,
      useFactory: (config: ConfigService) => createAiProvider(config),
      inject: [ConfigService],
    },
    { provide: FinancialReportRepository, useClass: PrismaFinancialReportRepository },
    { provide: FinancialDataSource, useClass: MarketsFinancialDataSource },
    {
      provide: FinancialReportService,
      useFactory: (
        repo: FinancialReportRepository,
        provider: AiProvider,
        dataSource: FinancialDataSource,
      ) => new FinancialReportService(repo, provider, dataSource),
      inject: [FinancialReportRepository, AiProvider, FinancialDataSource],
    },
  ],
})
export class FinancialReportsModule {}
