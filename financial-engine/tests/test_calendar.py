from datetime import date, datetime, timezone

from app.market_calendar import get_exchange, last_completed_session, session_status


def utc(y, m, d, h, mi=0):
    return datetime(y, m, d, h, mi, tzinfo=timezone.utc)


def test_nse_open_status():
    nse = get_exchange("NSE")
    # 2026-01-05 is a Monday. 05:00 UTC = 10:30 IST → within 09:15–15:30.
    status = session_status(nse, utc(2026, 1, 5, 5, 0))
    assert status["status"] == "open"
    assert status["is_trading_day"] is True


def test_nse_closed_after_hours():
    nse = get_exchange("NSE")
    # 12:00 UTC = 17:30 IST → after close.
    status = session_status(nse, utc(2026, 1, 5, 12, 0))
    assert status["status"] == "closed"


def test_nse_last_session_before_close_is_previous_trading_day():
    nse = get_exchange("NSE")
    # Monday 2026-01-05 before close → previous trading day = Friday 2026-01-02.
    assert last_completed_session(nse, utc(2026, 1, 5, 5, 0)) == date(2026, 1, 2)


def test_nse_last_session_after_close_is_today():
    nse = get_exchange("NSE")
    assert last_completed_session(nse, utc(2026, 1, 5, 12, 0)) == date(2026, 1, 5)


def test_nse_weekend_last_session():
    nse = get_exchange("NSE")
    # Sunday 2026-01-04 → last completed session Friday 2026-01-02.
    assert last_completed_session(nse, utc(2026, 1, 4, 12, 0)) == date(2026, 1, 2)


def test_nse_holiday_is_closed():
    nse = get_exchange("NSE")
    # 2026-01-26 Republic Day (holiday) → closed, last session Friday 2026-01-23.
    status = session_status(nse, utc(2026, 1, 26, 6, 0))
    assert status["status"] == "closed"
    assert status["is_trading_day"] is False
    assert last_completed_session(nse, utc(2026, 1, 26, 12, 0)) == date(2026, 1, 23)


def test_nyse_timezone_after_close():
    nyse = get_exchange("NYSE")
    # 2026-01-05 21:30 UTC = 16:30 ET → after 16:00 close.
    status = session_status(nyse, utc(2026, 1, 5, 21, 30))
    assert status["status"] == "closed"
    assert last_completed_session(nyse, utc(2026, 1, 5, 21, 30)) == date(2026, 1, 5)
