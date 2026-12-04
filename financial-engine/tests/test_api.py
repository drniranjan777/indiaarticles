from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_provider_status_is_mock_without_credentials():
    res = client.get("/provider-status")
    assert res.status_code == 200
    assert res.json()["mode"] == "mock"


def test_list_exchanges_includes_nse():
    res = client.get("/exchanges")
    assert res.status_code == 200
    codes = {e["code"] for e in res.json()}
    assert "NSE" in codes and "NYSE" in codes


def test_exchange_status_and_last_session():
    assert client.get("/exchanges/NSE/status").status_code == 200
    body = client.get("/exchanges/NSE/last-session").json()
    assert "last_completed_session" in body


def test_unknown_exchange_404():
    assert client.get("/exchanges/ZZZ/status").status_code == 404


def test_analysis_returns_indicators_with_provenance():
    res = client.get("/analysis/NSE/NIFTY50")
    assert res.status_code == 200
    body = res.json()
    assert body["instrument"]["exchange"] == "NSE"
    assert body["provenance"]["is_mock"] is True
    assert body["indicators"]["trend"]["ema_50"] is not None
    assert "disclaimer" in body
    assert body["provenance"]["data_status"]["label"] != "live"
    assert body["snapshot"]["close"] is not None
    assert "change_pct" in body["snapshot"]


def test_market_overview_has_regions():
    res = client.get("/markets/overview")
    assert res.status_code == 200
    body = res.json()
    assert "india" in body["regions"]
    assert len(body["regions"]["india"]) >= 1
