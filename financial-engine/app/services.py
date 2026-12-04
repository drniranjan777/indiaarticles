"""Ties market data to the indicator engine and builds API responses with full
provenance (provider, timestamps, data status, disclaimer)."""
from __future__ import annotations

from typing import Any

import pandas as pd

from .config import Settings
from .data import MarketDataService, ProviderError, classify_status, quality_checks
from .data.base import OHLCVSeries
from .indicators import engine
from .market_calendar import get_exchange, last_completed_session

DISCLAIMER = (
    "Analytical information only, not investment advice and not a recommendation. "
    "Figures come from the stated provider at the stated timestamp; technical signals are "
    "observations, not guarantees. Markets carry risk."
)

# Representative indices per region for the market overview.
INDICES: dict[str, list[tuple[str, str]]] = {
    "india": [("NSE", "NIFTY50"), ("NSE", "BANKNIFTY"), ("BSE", "SENSEX")],
    "us": [("NASDAQ", "IXIC"), ("NYSE", "DJI")],
    "global": [("LSE", "UKX"), ("JPX", "N225"), ("HKEX", "HSI")],
}


def series_to_df(series: OHLCVSeries) -> pd.DataFrame:
    index = pd.DatetimeIndex([b.timestamp for b in series.bars])
    return pd.DataFrame(
        {
            "open": [b.open for b in series.bars],
            "high": [b.high for b in series.bars],
            "low": [b.low for b in series.bars],
            "close": [b.close for b in series.bars],
            "volume": [b.volume for b in series.bars],
        },
        index=index,
    )


def _provenance(series: OHLCVSeries, settings: Settings, failover: list[str]) -> dict[str, Any]:
    ex = get_exchange(series.exchange)
    return {
        "provider": series.provider,
        "is_mock": series.is_mock,
        "failover": failover,
        "data_status": classify_status(series, settings),
        "last_completed_session": last_completed_session(ex).isoformat() if ex else None,
    }


def compute_analysis(
    service: MarketDataService,
    settings: Settings,
    exchange: str,
    symbol: str,
    timeframe: str = "1d",
    limit: int = 250,
) -> dict[str, Any]:
    series, failover = service.get_series(exchange, symbol, timeframe, limit)
    df = series_to_df(series)
    bars = series.bars
    last = bars[-1]
    prev = bars[-2].close if len(bars) > 1 else last.close
    change = last.close - prev
    snapshot = {
        "close": last.close,
        "previous_close": prev,
        "change": round(change, 2),
        "change_pct": round((change / prev * 100) if prev else 0.0, 2),
        "high": last.high,
        "low": last.low,
        "volume": last.volume,
        "as_of": last.timestamp.isoformat(),
    }
    return {
        "instrument": {
            "exchange": series.exchange,
            "symbol": series.symbol,
            "currency": series.currency,
            "timeframe": series.timeframe,
        },
        "provenance": _provenance(series, settings, failover),
        "quality": quality_checks(series),
        "snapshot": snapshot,
        "indicators": engine.compute(df),
        "disclaimer": DISCLAIMER,
    }


def get_market_data(
    service: MarketDataService,
    settings: Settings,
    exchange: str,
    symbol: str,
    timeframe: str = "1d",
    limit: int = 120,
) -> dict[str, Any]:
    series, failover = service.get_series(exchange, symbol, timeframe, limit)
    return {
        "instrument": {
            "exchange": series.exchange,
            "symbol": series.symbol,
            "currency": series.currency,
            "timeframe": series.timeframe,
        },
        "provenance": _provenance(series, settings, failover),
        "quality": quality_checks(series),
        "bars": [
            {
                "timestamp": b.timestamp.isoformat(),
                "open": b.open,
                "high": b.high,
                "low": b.low,
                "close": b.close,
                "volume": b.volume,
            }
            for b in series.bars
        ],
        "disclaimer": DISCLAIMER,
    }


def market_overview(service: MarketDataService, settings: Settings) -> dict[str, Any]:
    regions: dict[str, list[dict[str, Any]]] = {}
    for region, items in INDICES.items():
        rows: list[dict[str, Any]] = []
        for exchange, symbol in items:
            try:
                series, _ = service.get_series(exchange, symbol, "1d", 5)
            except ProviderError:
                continue
            if not series.bars:
                continue
            last = series.bars[-1]
            prev = series.bars[-2].close if len(series.bars) > 1 else last.close
            change = last.close - prev
            pct = (change / prev * 100) if prev else 0.0
            status = classify_status(series, settings)
            rows.append(
                {
                    "exchange": exchange,
                    "symbol": symbol,
                    "currency": series.currency,
                    "close": last.close,
                    "change": round(change, 2),
                    "change_pct": round(pct, 2),
                    "as_of": last.timestamp.isoformat(),
                    "data_status": status["label"],
                    "is_mock": series.is_mock,
                }
            )
        regions[region] = rows
    return {"regions": regions, "disclaimer": DISCLAIMER}
