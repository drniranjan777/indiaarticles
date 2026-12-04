from fastapi import APIRouter, Depends, HTTPException

from ..config import Settings
from ..data import MarketDataService, ProviderError
from ..deps import get_app_settings, get_service
from ..services import compute_analysis

router = APIRouter(prefix="/analysis", tags=["analysis"])


@router.get("/{exchange}/{symbol}")
def analysis(
    exchange: str,
    symbol: str,
    timeframe: str = "1d",
    limit: int = 250,
    service: MarketDataService = Depends(get_service),
    settings: Settings = Depends(get_app_settings),
):
    try:
        return compute_analysis(service, settings, exchange, symbol, timeframe, limit)
    except ProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
