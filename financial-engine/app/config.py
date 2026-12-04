"""Engine settings from environment. Licensed market-data provider credentials
are optional; without them the engine serves clearly-labelled mock data."""
from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass
class Settings:
    provider: str = ""
    api_key: str = ""
    freshness_live_seconds: int = 120
    freshness_delayed_seconds: int = 900
    stale_seconds: int = 3 * 24 * 3600

    @property
    def provider_configured(self) -> bool:
        return bool(self.provider and self.api_key)


def get_settings() -> Settings:
    return Settings(
        provider=os.getenv("MARKET_DATA_PROVIDER", ""),
        api_key=os.getenv("MARKET_DATA_API_KEY", ""),
        freshness_live_seconds=int(os.getenv("MKT_FRESH_LIVE_S", "120")),
        freshness_delayed_seconds=int(os.getenv("MKT_FRESH_DELAYED_S", "900")),
        stale_seconds=int(os.getenv("MKT_STALE_S", str(3 * 24 * 3600))),
    )
