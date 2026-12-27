import os
import sys
import tempfile

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app


def test_beginner_ai_tutor_and_followups():
    with TestClient(app) as client:
        reg = client.post(
            "/api/auth/register",
            json={
                "email": "beginner@trademind.ai",
                "username": "beginner1",
                "password": "Password123!",
                "full_name": "Sam Beginner",
            },
        )
        assert reg.status_code == 201
        headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

        # 1. Basic question: What is RSI?
        r1 = client.post("/api/ai/chat", headers=headers, json={"message": "What is RSI?"})
        assert r1.status_code == 200
        c1 = r1.json()["content"]
        assert "0 to 100" in c1
        assert "Oversold" in c1
        assert "TradeMind AI" in c1

        # 2. Follow-up question: "Give me an example" (must use conversation history)
        r2 = client.post("/api/ai/chat", headers=headers, json={"message": "Give me an example"})
        assert r2.status_code == 200
        c2 = r2.json()["content"]
        assert "RSI" in c2 and "example" in c2.lower()

        # 3. Follow-up question: "Why?"
        r3 = client.post("/api/ai/chat", headers=headers, json={"message": "Why?"})
        assert r3.status_code == 200
        assert "RSI" in r3.json()["content"]

        # 4. Explain actual bot log (HOLD vs BUY)
        log_hold = "[RSI_MEAN_REVERSION] BTC @ $94,250.00: RSI 48.2 within neutral band (35.0-68.0)"
        r4 = client.post("/api/ai/chat", headers=headers, json={"message": f"Explain this log: {log_hold}"})
        assert r4.status_code == 200
        c4 = r4.json()["content"]
        assert "HOLD" in c4
        assert "No — **HOLD**" in c4 or "did not" in c4.lower() or "stayed" in c4.lower()

        log_buy = "BOT BUY 0.025 BTC @ $94,000.00 ($2,350.00) — RSI 31.4 <= oversold 35.0"
        r5 = client.post("/api/ai/chat", headers=headers, json={"message": log_buy})
        assert r5.status_code == 200
        assert "simulated BUY order" in r5.json()["content"]

        # 5. Bot lifecycle terms
        r6 = client.post(
            "/api/ai/chat",
            headers=headers,
            json={"message": "What do START, STOP and HOLD mean?"},
        )
        assert r6.status_code == 200
        assert "START" in r6.json()["content"] and "HOLD" in r6.json()["content"]

        # 6. Data source question
        r7 = client.post(
            "/api/ai/chat",
            headers=headers,
            json={"message": "Where do cryptocurrency prices come from?"},
        )
        assert r7.status_code == 200
        assert "CoinGecko" in r7.json()["content"]

        # 7. Crypto basics, candles/volume, stop-loss/take-profit, EMA
        r8 = client.post(
            "/api/ai/chat",
            headers=headers,
            json={"message": "What is cryptocurrency and why do prices rise and fall?"},
        )
        assert r8.status_code == 200
        assert "supply and demand" in r8.json()["content"].lower()

        r9 = client.post(
            "/api/ai/chat",
            headers=headers,
            json={"message": "What are candles and volume?"},
        )
        assert r9.status_code == 200
        assert "OHLC" in r9.json()["content"]

        r10 = client.post(
            "/api/ai/chat",
            headers=headers,
            json={"message": "What is stop-loss and take-profit?"},
        )
        assert r10.status_code == 200
        assert "Stop-Loss" in r10.json()["content"]

        r11 = client.post(
            "/api/ai/chat",
            headers=headers,
            json={"message": "What is EMA?"},
        )
        assert r11.status_code == 200
        assert "EMA-9" in r11.json()["content"]
