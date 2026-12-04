import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { PrismaService } from '../prisma/prisma.service';
import { PipelineQueue } from './queue/pipeline-queue';

/**
 * Registers cron jobs from the active `automation_schedules` rows and runs the
 * daily pipeline on tick. Schedules are paused by default (see seed); admins
 * resume/pause them, which adds/removes the cron here. Timezone-aware.
 */
@Injectable()
export class SchedulerService implements OnModuleInit {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: SchedulerRegistry,
    private readonly queue: PipelineQueue,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      const schedules = await this.prisma.automationSchedule.findMany({
        where: { status: 'active' },
      });
      for (const s of schedules) {
        this.register(s.key, s.cron, s.timezone);
      }
    } catch (err) {
      this.logger.warn(`Scheduler init skipped: ${(err as Error).message}`);
    }
  }

  register(key: string, cron: string, timezone: string): void {
    this.remove(key);
    const job = new CronJob(
      cron,
      () => {
        this.queue
          .enqueue(`cron:${key}`)
          .catch((err) =>
            this.logger.error(`Pipeline trigger failed: ${(err as Error).message}`),
          );
      },
      null,
      true,
      timezone,
    );
    this.registry.addCronJob(key, job);
    job.start();
    this.logger.log(`Scheduled "${key}" (${cron} ${timezone})`);
  }

  remove(key: string): void {
    try {
      this.registry.deleteCronJob(key);
    } catch {
      /* not registered — nothing to remove */
    }
  }
}
