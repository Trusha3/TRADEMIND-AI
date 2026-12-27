import os
import sys
import tempfile
import time
from datetime import datetime, timezone

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import Trade, User
from app.services.bot_engine import run_bot_cycle
from app.services.bot_scheduler import bot_scheduler
from app.services import bot_engine


def test_autonomous_bot_lifecycle_and_safety(monkeypatch):
    # 1. Start bot, test automatic background execution without clicking run-tick, pause, resume, stop
    with TestClient(app) as client:
        reg = client.post(
            "/api/auth/register",
            json={
                "email": "auto@trademind.ai",
                "username": "autotrader",
                "password": "Password123!",
                "full_name": "Auto Trader",
            },
        )
        assert reg.status_code == 201
        token = reg.json()["access_token"]
        user_id = reg.json()["user"]["id"]
        headers = {"Authorization": f"Bearer {token}"}

        # Configure 5s interval for fast test verification
        cfg = client.put(
            "/api/bot/config",
            headers=headers,
            json={"strategy": "RSI_MEAN_REVERSION", "symbol": "BTC", "interval_seconds": 5},
        )
        assert cfg.status_code == 200
        assert cfg.json()["interval_seconds"] == 5

        # Start bot & verify no duplicate workers if started twice
        s1 = client.post("/api/bot/start", headers=headers)
        assert s1.status_code == 200
        assert s1.json()["status"] == "RUNNING"
        s2 = client.post("/api/bot/start", headers=headers)
        assert s2.status_code == 200
        assert bot_scheduler.has_worker(user_id)
        assert bot_scheduler.active_worker_count() == 1

        # Wait ~6.2s for automatic background execution WITHOUT calling /run-tick
        time.sleep(6.2)
        st = client.get("/api/bot/status", headers=headers).json()
        assert st["execution_count"] >= 1, f"Expected autonomous cycle execution, got {st}"
        assert st["last_action"] in ("BUY", "SELL", "HOLD")

        # Pause bot
        p = client.post("/api/bot/pause", headers=headers)
        assert p.status_code == 200
        assert p.json()["status"] == "PAUSED"
        assert not bot_scheduler.has_worker(user_id)

        # Resume bot
        r = client.post("/api/bot/resume", headers=headers)
        assert r.status_code == 200
        assert r.json()["status"] == "RUNNING"
        assert bot_scheduler.has_worker(user_id)

        # Stop bot
        stop_res = client.post("/api/bot/stop", headers=headers)
        assert stop_res.status_code == 200
        assert stop_res.json()["status"] == "STOPPED"
        assert not bot_scheduler.has_worker(user_id)

        # Start again before simulating server restart
        assert client.post("/api/bot/start", headers=headers).json()["status"] == "RUNNING"

    # 2. Simulate server restart: new TestClient lifespan should restore RUNNING bot cleanly
    with TestClient(app) as client2:
        assert bot_scheduler.active_worker_count() == 1
        assert bot_scheduler.has_worker(user_id)
        login = client2.post(
            "/api/auth/login",
            json={"email": "auto@trademind.ai", "password": "Password123!"},
        )
        headers2 = {"Authorization": f"Bearer {login.json()['access_token']}"}
        st2 = client2.get("/api/bot/status", headers=headers2).json()
        assert st2["status"] == "RUNNING"
        client2.post("/api/bot/stop", headers=headers2)

    # 3. Test unavailable market data safety guard & daily loss limit auto-stop
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()

        # Mock unavailable market data
        monkeypatch.setattr(
            bot_engine,
            "get_market_history",
            lambda sym, tf: {
                "symbol": sym,
                "timeframe": tf,
                "points": [{"timestamp": 1000, "close": 90000.0}] * 20,
                "data_status": "unavailable",
                "status_message": "Simulated outage",
            },
        )
        monkeypatch.setattr(bot_engine, "get_coin_price", lambda sym: (90000.0, "unavailable"))
        res_unavail = run_bot_cycle(db, user)
        assert res_unavail["action"] == "HOLD"
        assert res_unavail["trade_id"] is None
        assert "unavailable" in res_unavail["reason"].lower()

        # Insert a losing trade exceeding 5% daily loss limit -> bot must auto-stop
        losing_trade = Trade(
            user_id=user.id,
            symbol="BTC",
            side="SELL",
            quantity=0.1,
            price=80000.0,
            total_usd=8000.0,
            fee_usd=8.0,
            realized_pnl_usd=-6000.0,
            source="MANUAL",
            strategy="Test Loss",
            created_at=datetime.now(timezone.utc),
        )
        db.add(losing_trade)
        db.commit()

        res_loss = run_bot_cycle(db, user)
        assert res_loss["action"] == "STOP"
        assert "Daily loss limit" in res_loss["reason"]
    finally:
        db.close()
