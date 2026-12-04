from fastapi import APIRouter, Depends, HTTPException

from ..data import MarketDataService
from ..deps import get_service
from ..market_calendar import EXCHANGES, get_exchange, last_completed_session, session_status

router = APIRouter(prefix="/exchanges", tags=["exchanges"])


@router.get("")
def list_exchanges():
    return [
        {
            "code": e.code,
            "name": e.name,
            "timezone": e.timezone,
            "currency": e.currency,
            "country": e.country,
            "open": e.open_time.isoformat(),
            "close": e.close_time.isoformat(),
        }
        for e in EXCHANGES.values()
    ]


@router.get("/{code}/status")
def exchange_status(code: str):
    ex = get_exchange(code)
    if ex is None:
        raise HTTPException(status_code=404, detail="Unknown exchange")
    return session_status(ex)


@router.get("/{code}/last-session")
def exchange_last_session(code: str):
    ex = get_exchange(code)
    if ex is None:
        raise HTTPException(status_code=404, detail="Unknown exchange")
    return {"exchange": ex.code, "last_completed_session": last_completed_session(ex).isoformat()}


@router.get("/{code}/instruments")
def exchange_instruments(code: str, service: MarketDataService = Depends(get_service)):
    ex = get_exchange(code)
    if ex is None:
        raise HTTPException(status_code=404, detail="Unknown exchange")
    return [
        {"symbol": i.symbol, "name": i.name, "exchange": i.exchange, "type": i.type}
        for i in service.list_instruments(code)
    ]
