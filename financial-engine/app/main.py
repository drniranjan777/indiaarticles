"""India Articles — Financial Engine (FastAPI).

Deterministic financial-data and technical-analysis engine. Market numbers come
from licensed provider adapters (or clearly-labelled mock data in dev) and
indicators are computed here in Python — never invented or computed by an LLM.
"""
from datetime import datetime, timezone

from fastapi import FastAPI

from .config import get_settings
from .routers import analysis, exchanges, markets

app = FastAPI(
    title="India Articles Financial Engine",
    version="0.2.0",
    description="Deterministic financial-data and technical-analysis engine.",
)


@app.get("/health", tags=["health"])
def health() -> dict:
    return {
        "status": "ok",
        "service": "financial-engine",
        "version": "0.2.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/", tags=["health"])
def root() -> dict:
    return {"service": "India Articles Financial Engine", "docs": "/docs"}


@app.get("/provider-status", tags=["health"])
def provider_status() -> dict:
    settings = get_settings()
    return {
        "configured": settings.provider_configured,
        "provider": settings.provider or "mock",
        "mode": "live" if settings.provider_configured else "mock",
        "note": "Mock data is for development only and is never labelled live.",
    }


app.include_router(exchanges.router)
app.include_router(markets.router)
app.include_router(analysis.router)
