"""Indicator engine: computes the full indicator set from an OHLCV frame and
records calculation metadata (method, params, dataset size, data timestamp,
engine version)."""
from __future__ import annotations

from typing import Any

import pandas as pd

from . import core

# Default indicator parameters (documented, versioned).
PARAMS: dict[str, Any] = {
    "ema_periods": [9, 21, 50, 100, 200],
    "sma_periods": [20, 50, 100, 200],
    "rsi_period": 14,
    "macd": {"fast": 12, "slow": 26, "signal": 9},
    "bollinger": {"period": 20, "num_std": 2.0},
    "atr_period": 14,
    "fibonacci_lookback": 60,
}


def _trend_state(close: float | None, ema_50: float | None, ema_200: float | None) -> str:
    if close is None or ema_50 is None or ema_200 is None:
        return "unknown"
    if close > ema_50 > ema_200:
        return "bullish"
    if close < ema_50 < ema_200:
        return "bearish"
    return "mixed"


def _momentum_state(rsi_value: float | None) -> str:
    if rsi_value is None:
        return "unknown"
    if rsi_value >= 70:
        return "overbought"
    if rsi_value <= 30:
        return "oversold"
    return "neutral"


def compute(df: pd.DataFrame) -> dict[str, Any]:
    """Compute the indicator set from an OHLCV DataFrame.

    `df` must have columns: open, high, low, close, volume, and be ordered
    oldest→newest with a DatetimeIndex (or a 'timestamp' column).
    """
    required = {"open", "high", "low", "close", "volume"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"OHLCV frame missing columns: {sorted(missing)}")
    if len(df) == 0:
        raise ValueError("OHLCV frame is empty")

    close = df["close"]
    high = df["high"]
    low = df["low"]
    volume = df["volume"]

    last_close = core._last_float(close)

    trend = {f"ema_{p}": core._last_float(core.ema(close, p)) for p in PARAMS["ema_periods"]}
    trend.update({f"sma_{p}": core._last_float(core.sma(close, p)) for p in PARAMS["sma_periods"]})

    macd_df = core.macd(close, **PARAMS["macd"])
    rsi_value = core._last_float(core.rsi(close, PARAMS["rsi_period"]))
    momentum = {
        "rsi_14": rsi_value,
        "macd": core._last_float(macd_df["macd"]),
        "macd_signal": core._last_float(macd_df["signal"]),
        "macd_histogram": core._last_float(macd_df["histogram"]),
    }

    bb = core.bollinger_bands(close, **PARAMS["bollinger"])
    volatility = {
        "bb_upper": core._last_float(bb["upper"]),
        "bb_middle": core._last_float(bb["middle"]),
        "bb_lower": core._last_float(bb["lower"]),
        "atr_14": core._last_float(core.atr(high, low, close, PARAMS["atr_period"])),
    }

    volume_block = {"vwap": core._last_float(core.vwap(high, low, close, volume))}

    # Pivots from the most recent completed bar.
    last = df.iloc[-1]
    pivots = core.pivot_points(float(last["high"]), float(last["low"]), float(last["close"]))

    # Fibonacci from the recent swing high/low.
    lookback = min(PARAMS["fibonacci_lookback"], len(df))
    window = df.iloc[-lookback:]
    fib = core.fibonacci_retracements(float(window["high"].max()), float(window["low"].min()))

    ema_50 = trend.get("ema_50")
    ema_200 = trend.get("ema_200")

    as_of = None
    if isinstance(df.index, pd.DatetimeIndex):
        as_of = df.index[-1].isoformat()
    elif "timestamp" in df.columns:
        as_of = str(df["timestamp"].iloc[-1])

    return {
        "engine_version": core.ENGINE_VERSION,
        "as_of": as_of,
        "data_points": int(len(df)),
        "trend": trend,
        "momentum": momentum,
        "volatility": volatility,
        "volume": volume_block,
        "levels": {"pivots": pivots, "fibonacci": fib},
        "signals": {
            "trend_state": _trend_state(last_close, ema_50, ema_200),
            "momentum_state": _momentum_state(rsi_value),
        },
        "params": PARAMS,
    }
