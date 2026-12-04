"""Market-data provider boundary. Swap vendors behind `MarketDataProvider`
without touching the rest of the engine."""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime


@dataclass
class OHLCVBar:
    timestamp: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float


@dataclass
class OHLCVSeries:
    exchange: str
    symbol: str
    currency: str
    timeframe: str
    provider: str
    is_mock: bool
    bars: list[OHLCVBar]

    @property
    def last_timestamp(self) -> datetime | None:
        return self.bars[-1].timestamp if self.bars else None


@dataclass
class Instrument:
    symbol: str
    name: str
    exchange: str
    type: str  # index | equity | etf | ...


class ProviderError(Exception):
    """Raised when a provider cannot serve a request (triggers failover)."""


class MarketDataProvider(ABC):
    name: str
    is_mock: bool

    @abstractmethod
    def list_instruments(self, exchange: str) -> list[Instrument]:
        ...

    @abstractmethod
    def get_ohlcv(
        self,
        exchange: str,
        symbol: str,
        timeframe: str = "1d",
        limit: int = 250,
    ) -> OHLCVSeries:
        ...
