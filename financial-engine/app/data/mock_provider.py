"""Deterministic synthetic market-data provider for local dev and tests.

Clearly labelled (`is_mock = True`); its data is never presented as live. Data is
seeded by symbol so results are reproducible, and bars are stamped on real past
trading sessions of the exchange so calendar logic stays meaningful.
"""
from __future__ import annotations

import random
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from ..market_calendar import get_exchange, last_completed_session
from ..market_calendar.sessions import _is_trading_day
from .base import Instrument, MarketDataProvider, OHLCVBar, OHLCVSeries, ProviderError

_INSTRUMENTS: dict[str, list[tuple[str, str, str]]] = {
    "NSE": [("NIFTY50", "Nifty 50", "index"), ("BANKNIFTY", "Nifty Bank", "index"), ("RELIANCE", "Reliance Industries", "equity")],
    "BSE": [("SENSEX", "S&P BSE Sensex", "index"), ("TCS", "Tata Consultancy Services", "equity")],
    "NYSE": [("DJI", "Dow Jones Industrial Average", "index"), ("JPM", "JPMorgan Chase", "equity")],
    "NASDAQ": [("IXIC", "Nasdaq Composite", "index"), ("AAPL", "Apple", "equity"), ("MSFT", "Microsoft", "equity")],
    "LSE": [("UKX", "FTSE 100", "index")],
    "JPX": [("N225", "Nikkei 225", "index")],
    "SSE": [("SSEC", "SSE Composite", "index")],
    "HKEX": [("HSI", "Hang Seng Index", "index")],
    "ASX": [("XJO", "S&P/ASX 200", "index")],
}


class MockMarketDataProvider(MarketDataProvider):
    name = "mock"
    is_mock = True

    def list_instruments(self, exchange: str) -> list[Instrument]:
        rows = _INSTRUMENTS.get(exchange.upper(), [])
        return [Instrument(symbol=s, name=n, exchange=exchange.upper(), type=t) for s, n, t in rows]

    def _trading_days(self, exchange: str, end: date, count: int) -> list[date]:
        ex = get_exchange(exchange)
        days: list[date] = []
        day = end
        while len(days) < count:
            if ex is None or _is_trading_day(ex, day):
                days.append(day)
            day -= timedelta(days=1)
        return list(reversed(days))

    def get_ohlcv(
        self,
        exchange: str,
        symbol: str,
        timeframe: str = "1d",
        limit: int = 250,
    ) -> OHLCVSeries:
        ex = get_exchange(exchange)
        if ex is None:
            raise ProviderError(f"Unknown exchange: {exchange}")
        currency = ex.currency
        end = last_completed_session(ex)
        days = self._trading_days(exchange, end, max(1, limit))

        seed = abs(hash(f"{exchange}:{symbol}")) % (2**32)
        rng = random.Random(seed)
        price = 100.0 + (seed % 900)
        close_tz = ZoneInfo(ex.timezone)

        bars: list[OHLCVBar] = []
        for d in days:
            drift = 0.05
            change = rng.uniform(-1.0, 1.0) * (price * 0.015) + drift
            open_ = price
            close = max(1.0, price + change)
            high = max(open_, close) + rng.uniform(0, price * 0.01)
            low = min(open_, close) - rng.uniform(0, price * 0.01)
            volume = float(int(rng.uniform(1e5, 1e6)))
            ts = datetime.combine(d, ex.close_time, tzinfo=close_tz)
            bars.append(OHLCVBar(ts, round(open_, 2), round(high, 2), round(low, 2), round(close, 2), volume))
            price = close

        return OHLCVSeries(
            exchange=exchange.upper(),
            symbol=symbol.upper(),
            currency=currency,
            timeframe=timeframe,
            provider=self.name,
            is_mock=True,
            bars=bars,
        )
