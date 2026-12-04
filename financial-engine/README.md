# Financial Engine

Deterministic financial-data and technical-analysis engine (Python + FastAPI).

## Run locally

```bash
cd financial-engine
python -m venv .venv
. .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# Health: http://localhost:8000/health   Docs: http://localhost:8000/docs
```

## Status

Phase 1 is a health/version stub. Phase 4 adds licensed market-data provider adapters,
exchange-calendar logic, and deterministic indicators (EMA, SMA, RSI, MACD, Bollinger
Bands, ATR, VWAP, pivots, Fibonacci) tested against known datasets. The AI layer may
explain results but never computes or alters the numbers.
