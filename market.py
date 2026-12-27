from fastapi import APIRouter, Depends, HTTPException, Query

from ..auth import get_current_user
from ..models import User
from ..schemas import MarketListResponse, MarketHistoryResponse
from ..services.market_data import get_market_coins, get_market_history

router = APIRouter(prefix="/api/market", tags=["Market Data"])


@router.get("/coins", response_model=MarketListResponse)
def list_coins(
    refresh: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
):
    return get_market_coins(force_refresh=refresh)


@router.get("/history/{symbol}", response_model=MarketHistoryResponse)
def coin_history(
    symbol: str,
    timeframe: str = Query(default="1H", pattern="^(1H|4H|1D|1W|1h|4h|1d|1w)$"),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_market_history(symbol, timeframe.upper())
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
