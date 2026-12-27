import os
import sys
import tempfile

# Use a temporary SQLite database for tests
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app


def test_full_backend_flow():
    with TestClient(app) as client:
        # 1. Health
        r = client.get("/api/health")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"

        # 2. Register
        r = client.post(
            "/api/auth/register",
            json={
                "email": "trader@trademind.ai",
                "username": "trader1",
                "password": "Password123!",
                "full_name": "Alex Mercer",
            },
        )
        assert r.status_code == 201, r.text
        data = r.json()
        token = data["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        assert data["user"]["paper_cash_usd"] == 100000.0

        # 3. Login
        r = client.post(
            "/api/auth/login",
            json={"email": "trader@trademind.ai", "password": "Password123!"},
        )
        assert r.status_code == 200

        # 4. Market coins & history
        r = client.get("/api/market/coins", headers=headers)
        assert r.status_code == 200
        coins = r.json()["coins"]
        assert len(coins) >= 5
        assert r.json()["data_status"] in ("live", "cached", "delayed", "unavailable")

        for tf in ("1H", "4H", "1D", "1W"):
            hr = client.get(f"/api/market/history/BTC?timeframe={tf}", headers=headers)
            assert hr.status_code == 200
            assert len(hr.json()["points"]) > 10

        # 5. Paper Trading BUY & SELL
        r = client.post(
            "/api/trading/order",
            headers=headers,
            json={"symbol": "BTC", "side": "BUY", "quantity": 0.1},
        )
        assert r.status_code == 200, r.text
        assert r.json()["side"] == "BUY"

        r = client.get("/api/trading/portfolio", headers=headers)
        assert r.status_code == 200
        assert len(r.json()["holdings"]) == 1

        r = client.post(
            "/api/trading/order",
            headers=headers,
            json={"symbol": "BTC", "side": "SELL", "quantity": 0.05},
        )
        assert r.status_code == 200, r.text

        # 6. Trading Bot
        r = client.put(
            "/api/bot/config",
            headers=headers,
            json={"strategy": "EMA_CROSSOVER", "symbol": "ETH", "trade_amount_usd": 1500},
        )
        assert r.status_code == 200
        assert client.post("/api/bot/start", headers=headers).json()["is_running"] is True
        tick = client.post("/api/bot/run-tick", headers=headers)
        assert tick.status_code == 200
        assert client.post("/api/bot/stop", headers=headers).json()["is_running"] is False
        assert len(client.get("/api/bot/logs", headers=headers).json()) >= 2

        # 7. AI Signals, Risk, Analytics
        assert client.get("/api/signals", headers=headers).status_code == 200
        assert client.get("/api/risk/settings", headers=headers).status_code == 200
        assert client.put(
            "/api/risk/settings", headers=headers, json={"max_position_pct": 30.0}
        ).status_code == 200

        an = client.get("/api/analytics/summary", headers=headers)
        assert an.status_code == 200
        assert an.json()["total_trades"] >= 2

        # 8. AI Assistant (fallback mode)
        ai_res = client.post(
            "/api/ai/chat",
            headers=headers,
            json={"message": "Compare BTC and ETH"},
        )
        assert ai_res.status_code == 200
        assert "BTC" in ai_res.json()["content"]
        assert len(client.get("/api/ai/history", headers=headers).json()) == 2
