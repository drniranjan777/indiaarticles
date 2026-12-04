import { Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { PipelineService } from './pipeline.service';
import { SchedulerService } from './scheduler.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

@ApiTags('automation')
@ApiBearerAuth()
@Controller('automation')
export class AutomationController {
  constructor(
    private readonly pipeline: PipelineService,
    private readonly prisma: PrismaService,
    private readonly scheduler: SchedulerService,
  ) {}

  @Post('run')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Run the full daily pipeline now (research → draft → publish).' })
  run() {
    return this.pipeline.runDailyPipeline();
  }

  @Get('schedules')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'List automation schedules.' })
  schedules() {
    return this.prisma.automationSchedule.findMany({ orderBy: { key: 'asc' } });
  }

  @Post('schedules/:key/pause')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Pause a schedule (removes its cron).' })
  async pause(@Param('key') key: string) {
    const schedule = await this.prisma.automationSchedule.update({
      where: { key },
      data: { status: 'paused' },
    });
    this.scheduler.remove(key);
    return schedule;
  }

  @Post('schedules/:key/resume')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Resume a schedule (registers its cron).' })
  async resume(@Param('key') key: string) {
    const schedule = await this.prisma.automationSchedule.update({
      where: { key },
      data: { status: 'active' },
    });
    this.scheduler.register(key, schedule.cron, schedule.timezone);
    return schedule;
  }

  @Get('runs')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Recent workflow runs (history).' })
  runs() {
    return this.prisma.workflowRun.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  }
}
