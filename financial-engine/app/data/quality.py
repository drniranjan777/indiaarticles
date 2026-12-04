"""Data freshness labelling and quality checks. Delayed/stale data is never
labelled live; mock data is never labelled live."""
from __future__ import annotations

from datetime import datetime, timezone

from ..config import Settings
from ..market_calendar import get_exchange, session_status
from .base import OHLCVSeries


def classify_status(series: OHLCVSeries, settings: Settings, now: datetime | None = None) -> dict:
    now = now or datetime.now(timezone.utc)
    last = series.last_timestamp
    if last is None:
        return {"label": "no_data", "age_seconds": None, "market_status": "unknown", "is_mock": series.is_mock}

    age = (now - last).total_seconds()
    ex = get_exchange(series.exchange)
    market = session_status(ex, now)["status"] if ex else "unknown"

    if series.is_mock:
        # Synthetic data ends at the last completed session; never "live".
        label = "last_close"
    elif market == "open" and age <= settings.freshness_live_seconds:
        label = "live"
    elif market == "open" and age <= settings.freshness_delayed_seconds:
        label = "delayed"
    elif age >= settings.stale_seconds:
        label = "stale"
    else:
        label = "last_close"

    return {
        "label": label,
        "age_seconds": int(age),
        "market_status": market,
        "is_mock": series.is_mock,
        "as_of": last.isoformat(),
    }


def quality_checks(series: OHLCVSeries) -> dict:
    bars = series.bars
    issues: list[str] = []

    if not bars:
        return {"passed": False, "issues": ["no_bars"], "bars": 0}

    timestamps = [b.timestamp for b in bars]
    if any(timestamps[i] >= timestamps[i + 1] for i in range(len(timestamps) - 1)):
        issues.append("non_monotonic_timestamps")

    for b in bars:
        if b.high < max(b.open, b.close) or b.low > min(b.open, b.close) or b.volume < 0:
            issues.append("ohlc_inconsistent")
            break

    for i in range(1, len(bars)):
        prev = bars[i - 1].close
        if prev > 0 and abs(bars[i].close - prev) / prev > 0.5:
            issues.append("outlier_jump")
            break

    return {"passed": len(issues) == 0, "issues": issues, "bars": len(bars)}
