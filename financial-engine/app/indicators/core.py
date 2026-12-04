"""Deterministic technical indicators computed from validated OHLCV data.

Pure functions over pandas Series/DataFrames. The AI layer may explain these
results but must never compute or alter them. All functions are side-effect free
and validated against known datasets in tests/test_indicators.py.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

ENGINE_VERSION = "0.1.0"


def sma(series: pd.Series, period: int) -> pd.Series:
    """Simple moving average."""
    return series.rolling(window=period, min_periods=period).mean()


def ema(series: pd.Series, period: int) -> pd.Series:
    """Exponential moving average (standard, adjust=False)."""
    return series.ewm(span=period, adjust=False).mean()


def rsi(series: pd.Series, period: int = 14) -> pd.Series:
    """Wilder's Relative Strength Index."""
    delta = series.diff()
    gain = delta.clip(lower=0.0)
    loss = -delta.clip(upper=0.0)
    # Wilder smoothing is an EWM with alpha = 1/period.
    avg_gain = gain.ewm(alpha=1.0 / period, adjust=False, min_periods=period).mean()
    avg_loss = loss.ewm(alpha=1.0 / period, adjust=False, min_periods=period).mean()
    rs = avg_gain / avg_loss
    out = 100.0 - (100.0 / (1.0 + rs))
    # When there are no losses, RSI is 100; when no gains, 0.
    out = out.where(avg_loss != 0, 100.0)
    out = out.where(avg_gain != 0, out.where(avg_loss == 0, 0.0))
    return out


def macd(
    series: pd.Series,
    fast: int = 12,
    slow: int = 26,
    signal: int = 9,
) -> pd.DataFrame:
    """MACD line, signal line and histogram."""
    macd_line = ema(series, fast) - ema(series, slow)
    signal_line = macd_line.ewm(span=signal, adjust=False).mean()
    hist = macd_line - signal_line
    return pd.DataFrame({"macd": macd_line, "signal": signal_line, "histogram": hist})


def bollinger_bands(
    series: pd.Series,
    period: int = 20,
    num_std: float = 2.0,
) -> pd.DataFrame:
    """Bollinger Bands (middle = SMA, upper/lower = ± num_std * population std)."""
    middle = sma(series, period)
    std = series.rolling(window=period, min_periods=period).std(ddof=0)
    return pd.DataFrame(
        {"middle": middle, "upper": middle + num_std * std, "lower": middle - num_std * std}
    )


def true_range(high: pd.Series, low: pd.Series, close: pd.Series) -> pd.Series:
    prev_close = close.shift(1)
    tr = pd.concat(
        [high - low, (high - prev_close).abs(), (low - prev_close).abs()],
        axis=1,
    ).max(axis=1)
    return tr


def atr(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14) -> pd.Series:
    """Average True Range (Wilder smoothing)."""
    tr = true_range(high, low, close)
    return tr.ewm(alpha=1.0 / period, adjust=False, min_periods=period).mean()


def vwap(
    high: pd.Series,
    low: pd.Series,
    close: pd.Series,
    volume: pd.Series,
) -> pd.Series:
    """Volume-weighted average price (cumulative)."""
    typical = (high + low + close) / 3.0
    cum_vol = volume.cumsum()
    cum_tpv = (typical * volume).cumsum()
    return cum_tpv / cum_vol


def pivot_points(high: float, low: float, close: float) -> dict[str, float]:
    """Classic floor-trader pivot points from the previous session."""
    pivot = (high + low + close) / 3.0
    return {
        "pivot": pivot,
        "r1": 2 * pivot - low,
        "s1": 2 * pivot - high,
        "r2": pivot + (high - low),
        "s2": pivot - (high - low),
        "r3": high + 2 * (pivot - low),
        "s3": low - 2 * (high - pivot),
    }


def fibonacci_retracements(high: float, low: float) -> dict[str, float]:
    """Fibonacci retracement levels for a high→low range (documented method:
    level = high - (high - low) * ratio)."""
    diff = high - low
    ratios = {"0.0": 0.0, "23.6": 0.236, "38.2": 0.382, "50.0": 0.5, "61.8": 0.618, "100.0": 1.0}
    return {name: high - diff * ratio for name, ratio in ratios.items()}


def _last_float(series: pd.Series) -> float | None:
    """Last non-NaN value of a series as a float, or None."""
    clean = series.dropna()
    if clean.empty:
        return None
    return float(clean.iloc[-1])
