"""Builds the ordered provider list for failover. A configured licensed provider
is tried first, with the mock provider as the always-present fallback in dev."""
from __future__ import annotations

from ..config import Settings
from .base import MarketDataProvider
from .mock_provider import MockMarketDataProvider
from .pending_provider import PendingMarketDataProvider


def build_providers(settings: Settings) -> list[MarketDataProvider]:
    providers: list[MarketDataProvider] = []
    if settings.provider_configured:
        providers.append(PendingMarketDataProvider(settings.provider))
    providers.append(MockMarketDataProvider())
    return providers
