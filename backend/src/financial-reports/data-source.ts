import { Injectable } from '@nestjs/common';
import { MarketsService } from '../markets/markets.service';
import { AnalysisResponse } from './factsheet';

/** Where financial reports get their validated numbers from. */
export abstract class FinancialDataSource {
  abstract getAnalysis(exchange: string, symbol: string, timeframe: string): Promise<AnalysisResponse>;
}

@Injectable()
export class MarketsFinancialDataSource extends FinancialDataSource {
  constructor(private readonly markets: MarketsService) {
    super();
  }

  async getAnalysis(exchange: string, symbol: string, timeframe: string): Promise<AnalysisResponse> {
    return (await this.markets.analysis(exchange, symbol, timeframe)) as AnalysisResponse;
  }
}
