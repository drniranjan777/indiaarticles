import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Thin proxy to the Python financial engine. The engine is the single source of
 * market numbers (computed deterministically); this service never computes or
 * invents figures.
 */
@Injectable()
export class MarketsService {
  constructor(private readonly config: ConfigService) {}

  private base(): string {
    return this.config.get<string>('financialEngineUrl') ?? 'http://localhost:8000';
  }

  private async get(path: string): Promise<unknown> {
    let res: Response;
    try {
      res = await fetch(`${this.base()}${path}`);
    } catch {
      throw new HttpException('Financial engine is unreachable', 502);
    }
    if (!res.ok) {
      throw new HttpException(`Financial engine error (${res.status})`, 502);
    }
    return res.json();
  }

  overview() {
    return this.get('/markets/overview');
  }

  exchanges() {
    return this.get('/exchanges');
  }

  analysis(exchange: string, symbol: string, timeframe: string) {
    const qs = `?timeframe=${encodeURIComponent(timeframe)}`;
    return this.get(`/analysis/${encodeURIComponent(exchange)}/${encodeURIComponent(symbol)}${qs}`);
  }

  providerStatus() {
    return this.get('/provider-status');
  }
}
