from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import Base, engine, ensure_sqlite_columns
from .routers import auth, market, trading, bot, signals, analytics, risk, ai
from .services.bot_scheduler import bot_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_columns()
    await bot_scheduler.restore_running_bots()
    yield
    await bot_scheduler.shutdown()


app = FastAPI(
    title="TradeMind AI API",
    description="AI-Powered Cryptocurrency Paper-Trading Platform Backend",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(market.router)
app.include_router(trading.router)
app.include_router(bot.router)
app.include_router(signals.router)
app.include_router(analytics.router)
app.include_router(risk.router)
app.include_router(ai.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "TradeMind AI",
        "ai_mode": "openai" if settings.OPENAI_API_KEY else "fallback",
    }


# Serve built React frontend from the same FastAPI server when available
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
