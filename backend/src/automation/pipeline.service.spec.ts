import { PipelineService } from './pipeline.service';
import { InMemoryPipelineLock, PipelineLock } from './lock/pipeline-lock';

describe('PipelineService', () => {
  const newsroom = { run: jest.fn() } as any;
  const publishing = { publishAllApproved: jest.fn() } as any;

  beforeEach(() => {
    newsroom.run.mockReset();
    publishing.publishAllApproved.mockReset();
    newsroom.run.mockResolvedValue({ drafts: [{}, {}] });
    publishing.publishAllApproved.mockResolvedValue([{ published: true }, { published: false }]);
  });

  it('runs the pipeline under the lock and counts published drafts', async () => {
    const service = new PipelineService(newsroom, publishing, new InMemoryPipelineLock());
    const report = await service.runDailyPipeline();
    expect(report.ran).toBe(true);
    expect(report.published).toBe(1);
    expect(newsroom.run).toHaveBeenCalledTimes(1);
    expect(publishing.publishAllApproved).toHaveBeenCalledTimes(1);
  });

  it('skips when the lock is already held (no duplicate run)', async () => {
    const heldLock: PipelineLock = {
      acquire: jest.fn().mockResolvedValue(false),
      release: jest.fn().mockResolvedValue(undefined),
    };
    const service = new PipelineService(newsroom, publishing, heldLock);
    const report = await service.runDailyPipeline();
    expect(report.ran).toBe(false);
    expect(newsroom.run).not.toHaveBeenCalled();
  });

  it('releases the lock even if publishing throws', async () => {
    publishing.publishAllApproved.mockRejectedValueOnce(new Error('boom'));
    const lock = new InMemoryPipelineLock();
    const service = new PipelineService(newsroom, publishing, lock);
    await expect(service.runDailyPipeline()).rejects.toThrow('boom');
    // Lock must be free afterwards.
    expect(await lock.acquire('daily_news_cycle', 1000)).toBe(true);
  });
});
