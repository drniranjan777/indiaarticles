from functools import lru_cache

from .config import Settings, get_settings
from .data import MarketDataService, build_providers


@lru_cache
def get_service() -> MarketDataService:
    return MarketDataService(build_providers(get_settings()))


def get_app_settings() -> Settings:
    return get_settings()
