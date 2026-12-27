from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from .config import settings

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def ensure_sqlite_columns():
    """Safely add newly introduced BotConfig columns to existing SQLite databases."""
    if not settings.DATABASE_URL.startswith("sqlite"):
        return
    migrations = {
        "status": "VARCHAR(20) NOT NULL DEFAULT 'STOPPED'",
        "interval_seconds": "INTEGER NOT NULL DEFAULT 30",
        "next_run_at": "DATETIME",
        "execution_count": "INTEGER NOT NULL DEFAULT 0",
        "last_action": "VARCHAR(20) NOT NULL DEFAULT 'NONE'",
        "last_reason": "VARCHAR(500) NOT NULL DEFAULT ''",
        "last_error": "TEXT",
        "last_signal_signature": "VARCHAR(120) NOT NULL DEFAULT ''",
    }
    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(bot_configs)")).fetchall()}
        if not cols:
            return
        for col_name, col_def in migrations.items():
            if col_name not in cols:
                conn.execute(text(f"ALTER TABLE bot_configs ADD COLUMN {col_name} {col_def}"))
        # Sync status from legacy is_running if needed
        conn.execute(
            text("UPDATE bot_configs SET status = 'RUNNING' WHERE is_running = 1 AND status = 'STOPPED'")
        )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
