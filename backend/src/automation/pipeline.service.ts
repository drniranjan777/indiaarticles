import { Injectable, Logger } from '@nestjs/common';
import { NewsroomService } from '../newsroom/newsroom.service';
import { CycleReport } from '../newsroom/orchestrator';
import { PublishingService, PublishResult } from '../publishing/publishing.service';
import { PipelineLock } from './lock/pipeline-lock';

export interface PipelineReport {
  ran: boolean;
  reason?: string;
  cycle?: CycleReport;
  publish?: PublishResult[];
  published?: number;
}

const PIPELINE_KEY = 'daily_news_cycle';
const LOCK_TTL_MS = 10 * 60 * 1000;

/**
 * Runs the full daily pipeline under a distributed lock: research → verify →
 * draft (newsroom) then translate → SEO → publish (publishing). Publishing is
 * idempotent, so a re-run never double-publishes.
 */
@Injectable()
export class PipelineService {
  private readonly logger = new Logger(PipelineService.name);

  constructor(
    private readonly newsroom: NewsroomService,
    private readonly publishing: PublishingService,
    private readonly lock: PipelineLock,
  ) {}

  async runDailyPipeline(): Promise<PipelineReport> {
    const acquired = await this.lock.acquire(PIPELINE_KEY, LOCK_TTL_MS);
    if (!acquired) {
      this.logger.warn('Pipeline run skipped: another run is already in progress');
      return { ran: false, reason: 'a pipeline run is already in progress' };
    }
    try {
      const cycle = await this.newsroom.run();
      const publish = await this.publishing.publishAllApproved();
      const published = publish.filter((p) => p.published).length;
      this.logger.log(
        `Pipeline complete: ${cycle.drafts.length} draft(s), ${published} published`,
      );
      return { ran: true, cycle, publish, published };
    } finally {
      await this.lock.release(PIPELINE_KEY);
    }
  }
}
