import numpy as np
import pandas as pd
import pytest

from app.indicators import core, engine


def test_sma_last_value():
    s = pd.Series([1, 2, 3, 4, 5], dtype=float)
    assert core._last_float(core.sma(s, 3)) == pytest.approx(4.0)


def test_ema_constant_series():
    s = pd.Series([5.0] * 10)
    assert core._last_float(core.ema(s, 3)) == pytest.approx(5.0)


def test_macd_constant_is_zero():
    s = pd.Series([10.0] * 40)
    m = core.macd(s)
    assert core._last_float(m["macd"]) == pytest.approx(0.0, abs=1e-9)
    assert core._last_float(m["histogram"]) == pytest.approx(0.0, abs=1e-9)


def test_bollinger_constant_collapses():
    s = pd.Series([20.0] * 25)
    bb = core.bollinger_bands(s, 20, 2.0)
    assert core._last_float(bb["upper"]) == pytest.approx(20.0)
    assert core._last_float(bb["lower"]) == pytest.approx(20.0)


def test_rsi_all_gains_is_100():
    s = pd.Series([float(i) for i in range(1, 40)])
    assert core._last_float(core.rsi(s, 14)) == pytest.approx(100.0)


def test_rsi_all_losses_is_0():
    s = pd.Series([float(i) for i in range(40, 1, -1)])
    assert core._last_float(core.rsi(s, 14)) == pytest.approx(0.0)


def test_atr_constant_range():
    high = pd.Series([12.0] * 20)
    low = pd.Series([10.0] * 20)
    close = pd.Series([11.0] * 20)
    assert core._last_float(core.atr(high, low, close, 14)) == pytest.approx(2.0, abs=1e-6)


def test_vwap_known():
    high = pd.Series([10.0, 20.0])
    low = pd.Series([10.0, 20.0])
    close = pd.Series([10.0, 20.0])
    vol = pd.Series([1.0, 3.0])
    # typical prices 10 and 20; vwap = (10*1 + 20*3) / 4 = 17.5
    assert core._last_float(core.vwap(high, low, close, vol)) == pytest.approx(17.5)


def test_pivot_points():
    p = core.pivot_points(110.0, 90.0, 100.0)
    assert p["pivot"] == pytest.approx(100.0)
    assert p["r1"] == pytest.approx(110.0)
    assert p["s1"] == pytest.approx(90.0)


def test_fibonacci_levels():
    f = core.fibonacci_retracements(100.0, 0.0)
    assert f["38.2"] == pytest.approx(61.8)
    assert f["50.0"] == pytest.approx(50.0)
    assert f["0.0"] == pytest.approx(100.0)


def test_engine_compute_on_uptrend():
    n = 250
    close = pd.Series(np.linspace(100.0, 150.0, n))
    df = pd.DataFrame(
        {
            "open": close,
            "high": close + 1.0,
            "low": close - 1.0,
            "close": close,
            "volume": [1000.0] * n,
        }
    )
    out = engine.compute(df)
    assert out["engine_version"] == "0.1.0"
    assert out["data_points"] == n
    assert out["signals"]["trend_state"] == "bullish"
    assert out["signals"]["momentum_state"] == "overbought"
    assert out["trend"]["ema_50"] is not None


def test_engine_requires_columns():
    with pytest.raises(ValueError):
        engine.compute(pd.DataFrame({"close": [1.0, 2.0]}))
