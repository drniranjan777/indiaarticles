import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PipelineService } from './automation/pipeline.service';
import { PIPELINE_QUEUE } from './automation/queue/pipeline-queue';

/**
 * Standalone BullMQ worker process. Runs the daily pipeline for each enqueued
 * job, separate from the API process so runs scale independently and never
 * block request handling. Deploy as its own container/service (see
 * `docker-compose.prod.yml`). Requires `REDIS_URL` and the `bullmq` package.
 *
 * Start with: `node dist/worker.js` (or `pnpm --filter @india-articles/backend worker`).
 */
async function bootstrap(): Promise<void> {
  const logger = new Logger('Worker');
  const app = await NestFactory.createApplicationContext(AppModule, {
    // The worker does not serve HTTP; keep logs but no route setup.
    logger: ['error', 'warn', 'log'],
  });
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const redisUrl = config.get<string>('redis.url');
  if (!redisUrl) {
    logger.error('REDIS_URL is not set — the worker requires Redis. Exiting.');
    await app.close();
    process.exit(1);
  }

  const pipeline = app.get(PipelineService);

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Worker } = require('bullmq');

  const worker = new Worker(
    PIPELINE_QUEUE,
    async (job: { id?: string; name: string }) => {
      logger.log(`Processing pipeline job ${job.id ?? '(no id)'} (${job.name})`);
      const report = await pipeline.runDailyPipeline();
      logger.log(
        `Pipeline job ${job.id ?? ''} done: ran=${report.ran} published=${report.published ?? 0}`,
      );
      return report;
    },
    { connection: { url: redisUrl }, concurrency: 1 },
  );

  worker.on('failed', (job: { id?: string } | undefined, err: Error) => {
    logger.error(`Pipeline job ${job?.id ?? '(unknown)'} failed: ${err.message}`);
  });

  logger.log(`Worker listening on queue "${PIPELINE_QUEUE}"`);

  const shutdown = async (signal: string) => {
    logger.log(`${signal} received — closing worker`);
    await worker.close();
    await app.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

void bootstrap();
