"""Placeholder for a licensed market-data vendor. Wired as an adapter but
PENDING CONFIGURATION: every call raises so the service fails over to the next
provider. Replace with real vendor calls once credentials and a display/
redistribution licence are in place."""
from __future__ import annotations

from .base import Instrument, MarketDataProvider, OHLCVSeries, ProviderError


class PendingMarketDataProvider(MarketDataProvider):
    is_mock = False

    def __init__(self, name: str) -> None:
        self.name = name

    def list_instruments(self, exchange: str) -> list[Instrument]:
        raise ProviderError(f"Provider '{self.name}' is pending configuration")

    def get_ohlcv(
        self,
        exchange: str,
        symbol: str,
        timeframe: str = "1d",
        limit: int = 250,
    ) -> OHLCVSeries:
        raise ProviderError(f"Provider '{self.name}' is pending configuration")
