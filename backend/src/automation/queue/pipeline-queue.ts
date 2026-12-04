import { Logger } from '@nestjs/common';
import { PipelineService, PipelineReport } from '../pipeline.service';

/** BullMQ queue + job names, shared by the producer (scheduler) and the worker. */
export const PIPELINE_QUEUE = 'pipeline';
export const PIPELINE_JOB = 'daily-news-cycle';

export interface EnqueueResult {
  mode: 'inline' | 'queued';
  jobId?: string;
  report?: PipelineReport;
}

/**
 * Decouples "a pipeline run should happen" (triggered by the scheduler or an
 * admin) from "a pipeline run executes".
 *
 *  - In single-process/local/test mode the run executes inline.
 *  - In production, the scheduler enqueues a BullMQ job and a separate worker
 *    process (`src/worker.ts`) consumes it, so the API stays responsive and
 *    runs scale independently. The distributed lock still guards against two
 *    workers running the same cycle.
 */
export abstract class PipelineQueue {
  abstract enqueue(reason: string): Promise<EnqueueResult>;
}

/** Runs the pipeline immediately in the current process. */
export class InlinePipelineQueue extends PipelineQueue {
  constructor(private readonly pipeline: PipelineService) {
    super();
  }

  async enqueue(reason: string): Promise<EnqueueResult> {
    const report = await this.pipeline.runDailyPipeline();
    return { mode: 'inline', report, jobId: reason };
  }
}

/**
 * Enqueues a BullMQ job; the worker process does the work. `bullmq` is required
 * lazily so the build/tests do not depend on it being installed. If it cannot
 * be loaded, construction throws and the module falls back to inline mode.
 */
export class BullPipelineQueue extends PipelineQueue {
  private readonly logger = new Logger(BullPipelineQueue.name);
  private readonly queue: { add: (name: string, data: unknown) => Promise<{ id?: string }> };

  constructor(redisUrl: string) {
    super();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Queue } = require('bullmq');
    this.queue = new Queue(PIPELINE_QUEUE, { connection: { url: redisUrl } });
  }

  async enqueue(reason: string): Promise<EnqueueResult> {
    const job = await this.queue.add(PIPELINE_JOB, { reason, enqueuedAt: Date.now() });
    this.logger.log(`Enqueued pipeline job ${job.id ?? '(no id)'} (${reason})`);
    return { mode: 'queued', jobId: job.id };
  }
}
