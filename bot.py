from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import User, BotLog
from ..schemas import BotConfigOut, BotConfigUpdate, BotLogOut
from ..services.bot_engine import get_or_create_bot_config, add_bot_log, run_bot_cycle
from ..services.bot_scheduler import bot_scheduler
from ..services.market_data import COIN_BY_SYMBOL

router = APIRouter(prefix="/api/bot", tags=["Trading Bot"])


@router.get("/status", response_model=BotConfigOut)
def get_bot_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_or_create_bot_config(db, current_user.id)


@router.put("/config", response_model=BotConfigOut)
async def update_bot_config(
    payload: BotConfigUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cfg = get_or_create_bot_config(db, current_user.id)
    data = payload.model_dump(exclude_unset=True)
    if "symbol" in data:
        sym = data["symbol"].upper()
        if sym not in COIN_BY_SYMBOL:
            raise HTTPException(status_code=400, detail=f"Unsupported symbol: {sym}")
        data["symbol"] = sym
    for key, val in data.items():
        setattr(cfg, key, val)
    db.commit()
    db.refresh(cfg)
    add_bot_log(
        db,
        current_user.id,
        "INFO",
        cfg.symbol,
        "CONFIG",
        f"Updated bot config: {cfg.strategy} on {cfg.symbol} ({cfg.timeframe}, {cfg.interval_seconds}s, ${cfg.trade_amount_usd:,.0f}/trade)",
    )
    if cfg.status == "RUNNING":
        await bot_scheduler.reschedule(current_user.id)
        db.refresh(cfg)
    return cfg


@router.post("/start", response_model=BotConfigOut)
async def start_bot(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cfg = get_or_create_bot_config(db, current_user.id)
    cfg.status = "RUNNING"
    cfg.is_running = True
    cfg.last_error = None
    cfg.next_run_at = datetime.now(timezone.utc) + timedelta(seconds=max(5, cfg.interval_seconds))
    db.commit()
    db.refresh(cfg)
    add_bot_log(
        db,
        current_user.id,
        "INFO",
        cfg.symbol,
        "START",
        f"Autonomous bot started ({cfg.strategy} on {cfg.symbol} every {cfg.interval_seconds}s)",
    )
    bot_scheduler.ensure_worker(current_user.id)
    return cfg


@router.post("/pause", response_model=BotConfigOut)
async def pause_bot(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cfg = get_or_create_bot_config(db, current_user.id)
    cfg.status = "PAUSED"
    cfg.is_running = False
    cfg.next_run_at = None
    db.commit()
    db.refresh(cfg)
    await bot_scheduler.stop_worker(current_user.id)
    add_bot_log(db, current_user.id, "INFO", cfg.symbol, "PAUSE", "Bot paused by user")
    return cfg


@router.post("/resume", response_model=BotConfigOut)
async def resume_bot(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cfg = get_or_create_bot_config(db, current_user.id)
    cfg.status = "RUNNING"
    cfg.is_running = True
    cfg.last_error = None
    cfg.next_run_at = datetime.now(timezone.utc) + timedelta(seconds=max(5, cfg.interval_seconds))
    db.commit()
    db.refresh(cfg)
    add_bot_log(
        db,
        current_user.id,
        "INFO",
        cfg.symbol,
        "RESUME",
        f"Autonomous bot resumed (every {cfg.interval_seconds}s)",
    )
    bot_scheduler.ensure_worker(current_user.id)
    return cfg


@router.post("/stop", response_model=BotConfigOut)
async def stop_bot(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cfg = get_or_create_bot_config(db, current_user.id)
    cfg.status = "STOPPED"
    cfg.is_running = False
    cfg.next_run_at = None
    db.commit()
    db.refresh(cfg)
    await bot_scheduler.stop_worker(current_user.id)
    add_bot_log(db, current_user.id, "INFO", cfg.symbol, "STOP", "Bot stopped by user")
    return cfg


@router.post("/run-tick")
async def execute_bot_tick(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    lock = bot_scheduler._get_lock(current_user.id)
    async with lock:
        return run_bot_cycle(db, current_user)


@router.get("/logs", response_model=List[BotLogOut])
def get_bot_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(BotLog)
        .filter(BotLog.user_id == current_user.id)
        .order_by(BotLog.created_at.desc())
        .limit(50)
        .all()
    )
