from fastapi import APIRouter, Depends

from ..auth import get_current_user
from ..models import User
from ..services.signals import generate_ai_signals

router = APIRouter(prefix="/api/signals", tags=["AI Signals"])


@router.get("")
def get_signals(current_user: User = Depends(get_current_user)):
    return generate_ai_signals()
