import pytest

from app.config import Settings
from app.data import MarketDataService, ProviderError, classify_status, quality_checks
from app.data.mock_provider import MockMarketDataProvider
from app.data.pending_provider import PendingMarketDataProvider


def test_mock_provider_returns_bars():
    provider = MockMarketDataProvider()
    series = provider.get_ohlcv("NSE", "NIFTY50", limit=50)
    assert len(series.bars) == 50
    assert series.is_mock is True
    assert series.currency == "INR"
    # bars are chronologically ordered
    ts = [b.timestamp for b in series.bars]
    assert ts == sorted(ts)


def test_mock_provider_is_deterministic():
    a = MockMarketDataProvider().get_ohlcv("NSE", "RELIANCE", limit=10)
    b = MockMarketDataProvider().get_ohlcv("NSE", "RELIANCE", limit=10)
    assert [bar.close for bar in a.bars] == [bar.close for bar in b.bars]


def test_quality_checks_pass_on_mock():
    series = MockMarketDataProvider().get_ohlcv("NSE", "NIFTY50", limit=30)
    result = quality_checks(series)
    assert result["passed"] is True


def test_classify_mock_is_never_live():
    series = MockMarketDataProvider().get_ohlcv("NSE", "NIFTY50", limit=30)
    status = classify_status(series, Settings())
    assert status["is_mock"] is True
    assert status["label"] != "live"


def test_service_fails_over_to_mock():
    service = MarketDataService(
        [PendingMarketDataProvider("acme"), MockMarketDataProvider()]
    )
    series, errors = service.get_series("NSE", "NIFTY50", limit=20)
    assert series.provider == "mock"
    assert len(errors) == 1
    assert "pending configuration" in errors[0]


def test_service_raises_when_all_providers_fail():
    service = MarketDataService([PendingMarketDataProvider("acme")])
    with pytest.raises(ProviderError):
        service.get_series("NSE", "NIFTY50")
