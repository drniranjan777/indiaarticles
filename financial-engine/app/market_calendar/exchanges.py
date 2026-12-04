"""Exchange registry: timezone, trading hours, currency and holidays.

Holiday lists are a minimal, documented starter set (extend per exchange with an
official calendar before relying on them in production). Weekend handling covers
the common case.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, time


@dataclass(frozen=True)
class Exchange:
    code: str
    name: str
    timezone: str
    open_time: time
    close_time: time
    currency: str
    country: str
    holidays: frozenset[date] = field(default_factory=frozenset)


# A small 2026 holiday starter set (not exhaustive).
_NSE_HOLIDAYS_2026 = frozenset(
    {date(2026, 1, 26), date(2026, 8, 15), date(2026, 10, 2)}
)
_US_HOLIDAYS_2026 = frozenset(
    {date(2026, 1, 1), date(2026, 7, 3), date(2026, 12, 25)}
)

EXCHANGES: dict[str, Exchange] = {
    "NSE": Exchange("NSE", "National Stock Exchange of India", "Asia/Kolkata", time(9, 15), time(15, 30), "INR", "India", _NSE_HOLIDAYS_2026),
    "BSE": Exchange("BSE", "BSE Limited", "Asia/Kolkata", time(9, 15), time(15, 30), "INR", "India", _NSE_HOLIDAYS_2026),
    "NYSE": Exchange("NYSE", "New York Stock Exchange", "America/New_York", time(9, 30), time(16, 0), "USD", "United States", _US_HOLIDAYS_2026),
    "NASDAQ": Exchange("NASDAQ", "Nasdaq Stock Market", "America/New_York", time(9, 30), time(16, 0), "USD", "United States", _US_HOLIDAYS_2026),
    "LSE": Exchange("LSE", "London Stock Exchange", "Europe/London", time(8, 0), time(16, 30), "GBP", "United Kingdom"),
    "JPX": Exchange("JPX", "Japan Exchange Group", "Asia/Tokyo", time(9, 0), time(15, 0), "JPY", "Japan"),
    "SSE": Exchange("SSE", "Shanghai Stock Exchange", "Asia/Shanghai", time(9, 30), time(15, 0), "CNY", "China"),
    "HKEX": Exchange("HKEX", "Hong Kong Exchanges", "Asia/Hong_Kong", time(9, 30), time(16, 0), "HKD", "Hong Kong"),
    "ASX": Exchange("ASX", "Australian Securities Exchange", "Australia/Sydney", time(10, 0), time(16, 0), "AUD", "Australia"),
}


def get_exchange(code: str) -> Exchange | None:
    return EXCHANGES.get(code.upper())
