from datetime import datetime
from typing import Optional, List, Literal
from pydantic import BaseModel, EmailStr, Field


# --- Auth & User ---
class UserRegister(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(default="", max_length=150)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=150)
    username: Optional[str] = Field(default=None, min_length=3, max_length=50)


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    email: str
    username: str
    full_name: str
    paper_cash_usd: float
    initial_balance_usd: float
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Market Data ---
class CoinMarketOut(BaseModel):
    symbol: str
    name: str
    coingecko_id: str
    price: float
    change_24h_pct: float
    volume_24h: float
    market_cap: float
    high_24h: float
    low_24h: float
    sparkline: List[float] = []


class MarketListResponse(BaseModel):
    coins: List[CoinMarketOut]
    data_status: Literal["live", "cached", "delayed", "unavailable"]
    status_message: str
    updated_at: datetime


class CandlePoint(BaseModel):
    timestamp: int
    time_label: str
    open: float
    high: float
    low: float
    close: float
    volume: float


class MarketHistoryResponse(BaseModel):
    symbol: str
    timeframe: Literal["1H", "4H", "1D", "1W"]
    points: List[CandlePoint]
    data_status: Literal["live", "cached", "delayed", "unavailable"]
    status_message: str


# --- Trading & Portfolio ---
class OrderCreate(BaseModel):
    symbol: str = Field(..., min_length=2, max_length=15)
    side: Literal["BUY", "SELL"]
    quantity: float = Field(..., gt=0)
    source: str = Field(default="MANUAL")
    strategy: str = Field(default="Manual Order")
    notes: str = Field(default="", max_length=255)


class TradeOut(BaseModel):
    id: int
    symbol: str
    side: str
    quantity: float
    price: float
    total_usd: float
    fee_usd: float
    realized_pnl_usd: float
    source: str
    strategy: str
    notes: str
    created_at: datetime

    model_config = {"from_attributes": True}


class HoldingOut(BaseModel):
    symbol: str
    name: str
    quantity: float
    avg_buy_price: float
    current_price: float
    market_value_usd: float
    unrealized_pnl_usd: float
    unrealized_pnl_pct: float
    allocation_pct: float


class PortfolioOut(BaseModel):
    cash_usd: float
    holdings_value_usd: float
    total_equity_usd: float
    initial_balance_usd: float
    total_pnl_usd: float
    total_pnl_pct: float
    realized_pnl_usd: float
    unrealized_pnl_usd: float
    holdings: List[HoldingOut]
    market_status: str


# --- Trading Bot ---
class BotConfigUpdate(BaseModel):
    strategy: Optional[Literal["RSI_MEAN_REVERSION", "EMA_CROSSOVER", "MOMENTUM_BREAKOUT"]] = None
    symbol: Optional[str] = Field(default=None, min_length=2, max_length=15)
    trade_amount_usd: Optional[float] = Field(default=None, ge=50, le=500000)
    timeframe: Optional[Literal["1H", "4H", "1D", "1W"]] = None
    interval_seconds: Optional[int] = Field(default=None, ge=5, le=3600)
    rsi_oversold: Optional[float] = Field(default=None, ge=10, le=45)
    rsi_overbought: Optional[float] = Field(default=None, ge=55, le=90)
    stop_loss_pct: Optional[float] = Field(default=None, ge=0.5, le=50)
    take_profit_pct: Optional[float] = Field(default=None, ge=0.5, le=200)


class BotConfigOut(BaseModel):
    is_running: bool
    status: str
    strategy: str
    symbol: str
    trade_amount_usd: float
    timeframe: str
    interval_seconds: int
    rsi_oversold: float
    rsi_overbought: float
    stop_loss_pct: float
    take_profit_pct: float
    last_run_at: Optional[datetime]
    next_run_at: Optional[datetime]
    execution_count: int
    last_action: str
    last_reason: str
    last_error: Optional[str]

    model_config = {"from_attributes": True}


class BotLogOut(BaseModel):
    id: int
    level: str
    symbol: str
    action: str
    message: str
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Risk Management ---
class RiskSettingsUpdate(BaseModel):
    max_position_pct: Optional[float] = Field(default=None, ge=1, le=100)
    max_daily_loss_pct: Optional[float] = Field(default=None, ge=0.5, le=100)
    default_stop_loss_pct: Optional[float] = Field(default=None, ge=0.5, le=50)
    default_take_profit_pct: Optional[float] = Field(default=None, ge=0.5, le=200)
    max_open_positions: Optional[int] = Field(default=None, ge=1, le=50)
    enforce_risk_checks: Optional[bool] = None


class RiskSettingsOut(BaseModel):
    max_position_pct: float
    max_daily_loss_pct: float
    default_stop_loss_pct: float
    default_take_profit_pct: float
    max_open_positions: int
    enforce_risk_checks: bool

    model_config = {"from_attributes": True}


# --- AI Assistant ---
class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)


class ChatMessageOut(BaseModel):
    id: int
    role: str
    content: str
    mode: str
    created_at: datetime

    model_config = {"from_attributes": True}
