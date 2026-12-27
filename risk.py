from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import User
from ..schemas import RiskSettingsOut, RiskSettingsUpdate
from ..services.trading_engine import get_or_create_risk_settings

router = APIRouter(prefix="/api/risk", tags=["Risk Management"])


@router.get("/settings", response_model=RiskSettingsOut)
def get_risk_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_or_create_risk_settings(db, current_user.id)


@router.put("/settings", response_model=RiskSettingsOut)
def update_risk_settings(
    payload: RiskSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rs = get_or_create_risk_settings(db, current_user.id)
    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(rs, key, val)
    db.commit()
    db.refresh(rs)
    return rs
