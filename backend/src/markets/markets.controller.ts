import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MarketsService } from './markets.service';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

@ApiTags('markets')
@Controller('markets')
export class MarketsController {
  constructor(private readonly markets: MarketsService) {}

  @Public()
  @Get('overview')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120')
  @ApiOperation({ summary: 'Market overview (India/US/global indices) from the financial engine.' })
  overview() {
    return this.markets.overview();
  }

  @Public()
  @Get('exchanges')
  @ApiOperation({ summary: 'Supported exchanges and trading hours.' })
  exchanges() {
    return this.markets.exchanges();
  }

  @Get('provider-status')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.FINANCIAL_EDITOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Market-data provider status (live vs mock).' })
  providerStatus() {
    return this.markets.providerStatus();
  }

  @Public()
  @Get(':exchange/:symbol/analysis')
  @ApiOperation({ summary: 'Deterministic technical analysis for an instrument.' })
  analysis(
    @Param('exchange') exchange: string,
    @Param('symbol') symbol: string,
    @Query('timeframe') timeframe = '1d',
  ) {
    return this.markets.analysis(exchange, symbol, timeframe);
  }
}
