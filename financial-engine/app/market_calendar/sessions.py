"""Session resolution: current status and last completed trading session for an
exchange, respecting its own timezone, trading hours and holidays."""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from .exchanges import Exchange


def _is_trading_day(exchange: Exchange, day: date) -> bool:
    return day.weekday() < 5 and day not in exchange.holidays


def session_status(exchange: Exchange, now_utc: datetime | None = None) -> dict:
    """Return the exchange's current session status in its own timezone."""
    now_utc = now_utc or datetime.now(timezone.utc)
    local = now_utc.astimezone(ZoneInfo(exchange.timezone))
    trading_day = _is_trading_day(exchange, local.date())

    if not trading_day:
        status = "closed"
    elif local.time() < exchange.open_time:
        status = "pre_open"
    elif exchange.open_time <= local.time() < exchange.close_time:
        status = "open"
    else:
        status = "closed"

    return {
        "exchange": exchange.code,
        "timezone": exchange.timezone,
        "local_time": local.isoformat(),
        "is_trading_day": trading_day,
        "status": status,
    }


def last_completed_session(exchange: Exchange, now_utc: datetime | None = None) -> date:
    """The date of the most recent completed trading session.

    Today counts only once its close time has passed; otherwise the previous
    trading day (skipping weekends and holidays).
    """
    now_utc = now_utc or datetime.now(timezone.utc)
    local = now_utc.astimezone(ZoneInfo(exchange.timezone))
    today = local.date()

    if _is_trading_day(exchange, today) and local.time() >= exchange.close_time:
        return today

    day = today - timedelta(days=1)
    for _ in range(14):  # bounded lookback
        if _is_trading_day(exchange, day):
            return day
        day -= timedelta(days=1)
    return day
