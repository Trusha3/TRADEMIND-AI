from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(150), default="")
    hashed_password = Column(String(255), nullable=False)
    paper_cash_usd = Column(Float, default=100000.0, nullable=False)
    initial_balance_usd = Column(Float, default=100000.0, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    holdings = relationship("Holding", back_populates="user", cascade="all, delete-orphan")
    trades = relationship("Trade", back_populates="user", cascade="all, delete-orphan")
    bot_config = relationship("BotConfig", back_populates="user", uselist=False, cascade="all, delete-orphan")
    bot_logs = relationship("BotLog", back_populates="user", cascade="all, delete-orphan")
    risk_settings = relationship("RiskSettings", back_populates="user", uselist=False, cascade="all, delete-orphan")
    chat_messages = relationship("ChatMessage", back_populates="user", cascade="all, delete-orphan")


class Holding(Base):
    __tablename__ = "holdings"
    __table_args__ = (UniqueConstraint("user_id", "symbol", name="uq_user_symbol"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    symbol = Column(String(20), nullable=False, index=True)
    quantity = Column(Float, default=0.0, nullable=False)
    avg_buy_price = Column(Float, default=0.0, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="holdings")


class Trade(Base):
    __tablename__ = "trades"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    symbol = Column(String(20), nullable=False, index=True)
    side = Column(String(10), nullable=False)  # BUY or SELL
    quantity = Column(Float, nullable=False)
    price = Column(Float, nullable=False)
    total_usd = Column(Float, nullable=False)
    fee_usd = Column(Float, default=0.0, nullable=False)
    realized_pnl_usd = Column(Float, default=0.0, nullable=False)
    source = Column(String(30), default="MANUAL")  # MANUAL, BOT, AI_SIGNAL
    strategy = Column(String(60), default="Manual Order")
    notes = Column(String(255), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)

    user = relationship("User", back_populates="trades")


class BotConfig(Base):
    __tablename__ = "bot_configs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    is_running = Column(Boolean, default=False, nullable=False)
    status = Column(String(20), default="STOPPED", nullable=False)  # STOPPED, RUNNING, PAUSED, ERROR
    strategy = Column(String(50), default="RSI_MEAN_REVERSION", nullable=False)
    symbol = Column(String(20), default="BTC", nullable=False)
    trade_amount_usd = Column(Float, default=2500.0, nullable=False)
    timeframe = Column(String(10), default="1H", nullable=False)
    interval_seconds = Column(Integer, default=30, nullable=False)
    rsi_oversold = Column(Float, default=35.0, nullable=False)
    rsi_overbought = Column(Float, default=68.0, nullable=False)
    stop_loss_pct = Column(Float, default=3.0, nullable=False)
    take_profit_pct = Column(Float, default=6.0, nullable=False)
    last_run_at = Column(DateTime(timezone=True), nullable=True)
    next_run_at = Column(DateTime(timezone=True), nullable=True)
    execution_count = Column(Integer, default=0, nullable=False)
    last_action = Column(String(20), default="NONE", nullable=False)
    last_reason = Column(String(500), default="", nullable=False)
    last_error = Column(Text, nullable=True)
    last_signal_signature = Column(String(120), default="", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="bot_config")


class BotLog(Base):
    __tablename__ = "bot_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    level = Column(String(20), default="INFO")  # INFO, SIGNAL, TRADE, WARNING
    symbol = Column(String(20), default="BTC")
    action = Column(String(30), default="HOLD")  # BUY, SELL, HOLD, START, STOP
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)

    user = relationship("User", back_populates="bot_logs")


class RiskSettings(Base):
    __tablename__ = "risk_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    max_position_pct = Column(Float, default=25.0, nullable=False)
    max_daily_loss_pct = Column(Float, default=5.0, nullable=False)
    default_stop_loss_pct = Column(Float, default=3.0, nullable=False)
    default_take_profit_pct = Column(Float, default=7.5, nullable=False)
    max_open_positions = Column(Integer, default=6, nullable=False)
    enforce_risk_checks = Column(Boolean, default=True, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="risk_settings")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # user or assistant
    content = Column(Text, nullable=False)
    mode = Column(String(30), default="fallback")  # openai or fallback
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)

    user = relationship("User", back_populates="chat_messages")
