"""Market-data service: tries providers in order (failover) and surfaces which
providers were skipped."""
from __future__ import annotations

from .base import Instrument, MarketDataProvider, OHLCVSeries, ProviderError


class MarketDataService:
    def __init__(self, providers: list[MarketDataProvider]) -> None:
        if not providers:
            raise ValueError("MarketDataService requires at least one provider")
        self.providers = providers

    def get_series(
        self,
        exchange: str,
        symbol: str,
        timeframe: str = "1d",
        limit: int = 250,
    ) -> tuple[OHLCVSeries, list[str]]:
        errors: list[str] = []
        for provider in self.providers:
            try:
                return provider.get_ohlcv(exchange, symbol, timeframe, limit), errors
            except ProviderError as exc:
                errors.append(f"{getattr(provider, 'name', '?')}: {exc}")
        raise ProviderError("all providers failed: " + "; ".join(errors))

    def list_instruments(self, exchange: str) -> list[Instrument]:
        for provider in self.providers:
            try:
                return provider.list_instruments(exchange)
            except ProviderError:
                continue
        return []
