import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { NewsroomModule } from '../newsroom/newsroom.module';
import { PublishingModule } from '../publishing/publishing.module';
import { AutomationController } from './automation.controller';
import { PipelineService } from './pipeline.service';
import { SchedulerService } from './scheduler.service';
import {
  InMemoryPipelineLock,
  PipelineLock,
  RedisPipelineLock,
} from './lock/pipeline-lock';
import {
  BullPipelineQueue,
  InlinePipelineQueue,
  PipelineQueue,
} from './queue/pipeline-queue';
import { createRedisClient } from '../common/redis/redis.client';

const logger = new Logger('AutomationModule');

@Module({
  imports: [ScheduleModule.forRoot(), NewsroomModule, PublishingModule],
  controllers: [AutomationController],
  providers: [
    PipelineService,
    SchedulerService,
    {
      // Redis-backed lock in production (REDIS_URL set + ioredis available);
      // otherwise in-memory. Keeps multi-instance runs from colliding.
      provide: PipelineLock,
      inject: [ConfigService],
      useFactory: (config: ConfigService): PipelineLock => {
        const url = config.get<string>('redis.url');
        if (url) {
          const client = createRedisClient(url);
          if (client) {
            logger.log('Using Redis distributed pipeline lock');
            return new RedisPipelineLock(client);
          }
          logger.warn('REDIS_URL set but ioredis unavailable — using in-memory lock');
        }
        return new InMemoryPipelineLock();
      },
    },
    {
      // BullMQ queue when QUEUE_DRIVER=bull + Redis reachable; else inline runs.
      provide: PipelineQueue,
      inject: [ConfigService, PipelineService],
      useFactory: (config: ConfigService, pipeline: PipelineService): PipelineQueue => {
        const driver = config.get<string>('queue.driver');
        const url = config.get<string>('redis.url');
        if (driver === 'bull' && url) {
          try {
            logger.log('Using BullMQ pipeline queue');
            return new BullPipelineQueue(url);
          } catch (err) {
            logger.warn(
              `BullMQ unavailable (${(err as Error).message}) — running pipeline inline`,
            );
          }
        }
        return new InlinePipelineQueue(pipeline);
      },
    },
  ],
})
export class AutomationModule {}
