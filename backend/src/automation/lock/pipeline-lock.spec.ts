import { InMemoryPipelineLock, RedisPipelineLock } from './pipeline-lock';
import { RedisLike } from '../../common/redis/redis.client';

/**
 * In-process stand-in for Redis implementing just the `SET … NX PX` and the
 * token-matching release the lock relies on, including TTL expiry.
 */
class FakeRedis implements RedisLike {
  private store = new Map<string, { value: string; expiresAt: number }>();
  constructor(private now: () => number = () => Date.now()) {}

  advance(ms: number): void {
    const base = this.now();
    this.now = () => base + ms;
  }

  private live(key: string): string | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= this.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, _px: 'PX', ttlMs: number, _nx: 'NX') {
    if (this.live(key) !== null) return null; // NX: key exists → no-op
    this.store.set(key, { value, expiresAt: this.now() + ttlMs });
    return 'OK';
  }

  async eval(_script: string, _numKeys: number, key: string, token: string) {
    if (this.live(key) === token) {
      this.store.delete(key);
      return 1;
    }
    return 0;
  }

  async quit() {
    return 'OK';
  }
}

describe('RedisPipelineLock', () => {
  it('acquires via SET NX and blocks a second holder until released', async () => {
    const redis = new FakeRedis();
    const a = new RedisPipelineLock(redis);
    const b = new RedisPipelineLock(redis);
    expect(await a.acquire('daily', 60_000)).toBe(true);
    expect(await b.acquire('daily', 60_000)).toBe(false);
    await a.release('daily');
    expect(await b.acquire('daily', 60_000)).toBe(true);
  });

  it('only releases a lock it still owns (token match)', async () => {
    const redis = new FakeRedis();
    const a = new RedisPipelineLock(redis);
    const b = new RedisPipelineLock(redis);
    expect(await a.acquire('k', 1000)).toBe(true);
    // b never held it; its release must not free a's lock.
    await b.release('k');
    expect(await b.acquire('k', 1000)).toBe(false);
  });

  it('lets another instance acquire after the TTL expires', async () => {
    const redis = new FakeRedis();
    const a = new RedisPipelineLock(redis);
    const b = new RedisPipelineLock(redis);
    expect(await a.acquire('k', 1000)).toBe(true);
    redis.advance(1500);
    expect(await b.acquire('k', 1000)).toBe(true);
  });
});

describe('InMemoryPipelineLock', () => {
  it('prevents a second concurrent acquisition of the same key', async () => {
    const lock = new InMemoryPipelineLock();
    expect(await lock.acquire('daily', 1000)).toBe(true);
    expect(await lock.acquire('daily', 1000)).toBe(false);
    await lock.release('daily');
    expect(await lock.acquire('daily', 1000)).toBe(true);
  });

  it('allows different keys independently', async () => {
    const lock = new InMemoryPipelineLock();
    expect(await lock.acquire('a', 1000)).toBe(true);
    expect(await lock.acquire('b', 1000)).toBe(true);
  });
});
