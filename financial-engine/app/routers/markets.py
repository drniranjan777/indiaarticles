from fastapi import APIRouter, Depends, HTTPException

from ..config import Settings
from ..data import MarketDataService, ProviderError
from ..deps import get_app_settings, get_service
from ..services import get_market_data, market_overview

router = APIRouter(prefix="/markets", tags=["markets"])


@router.get("/overview")
def overview(
    service: MarketDataService = Depends(get_service),
    settings: Settings = Depends(get_app_settings),
):
    return market_overview(service, settings)


@router.get("/{exchange}/{symbol}")
def market_data(
    exchange: str,
    symbol: str,
    timeframe: str = "1d",
    limit: int = 120,
    service: MarketDataService = Depends(get_service),
    settings: Settings = Depends(get_app_settings),
):
    try:
        return get_market_data(service, settings, exchange, symbol, timeframe, limit)
    except ProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
