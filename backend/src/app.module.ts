import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import configuration from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { HealthModule } from './health/health.module';
import { NewsroomModule } from './newsroom/newsroom.module';
import { PublishingModule } from './publishing/publishing.module';
import { AutomationModule } from './automation/automation.module';
import { PublicModule } from './public/public.module';
import { MarketsModule } from './markets/markets.module';
import { FinancialReportsModule } from './financial-reports/financial-reports.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { CategoriesModule } from './categories/categories.module';
import { NewsSourcesModule } from './news-sources/news-sources.module';
import { AuditModule } from './audit/audit.module';
import { SettingsModule } from './settings/settings.module';
import { ArticlesModule } from './articles/articles.module';
import { MediaModule } from './media/media.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    HealthModule,
    NewsroomModule,
    PublishingModule,
    AutomationModule,
    PublicModule,
    MarketsModule,
    FinancialReportsModule,
    AnalyticsModule,
    CategoriesModule,
    NewsSourcesModule,
    AuditModule,
    SettingsModule,
    ArticlesModule,
    MediaModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
