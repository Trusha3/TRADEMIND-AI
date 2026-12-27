from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..config import settings
from ..database import get_db
from ..models import User, Holding, Trade
from ..schemas import OrderCreate, TradeOut, PortfolioOut
from ..services.trading_engine import compute_portfolio, execute_paper_order

router = APIRouter(prefix="/api/trading", tags=["Paper Trading"])


@router.get("/portfolio", response_model=PortfolioOut)
def get_portfolio(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return compute_portfolio(db, current_user)


@router.post("/order", response_model=TradeOut)
def place_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return execute_paper_order(
        db=db,
        user=current_user,
        symbol=payload.symbol,
        side=payload.side,
        quantity=payload.quantity,
        source=payload.source,
        strategy=payload.strategy,
        notes=payload.notes,
    )


@router.get("/history", response_model=List[TradeOut])
def trade_history(
    symbol: Optional[str] = Query(default=None),
    side: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Trade).filter(Trade.user_id == current_user.id)
    if symbol:
        query = query.filter(Trade.symbol == symbol.upper())
    if side and side.upper() in ("BUY", "SELL"):
        query = query.filter(Trade.side == side.upper())
    return query.order_by(Trade.created_at.desc()).limit(limit).all()


@router.post("/reset", response_model=PortfolioOut)
def reset_paper_account(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.query(Holding).filter(Holding.user_id == current_user.id).delete()
    db.query(Trade).filter(Trade.user_id == current_user.id).delete()
    current_user.paper_cash_usd = settings.INITIAL_PAPER_BALANCE
    current_user.initial_balance_usd = settings.INITIAL_PAPER_BALANCE
    db.commit()
    db.refresh(current_user)
    return compute_portfolio(db, current_user)
