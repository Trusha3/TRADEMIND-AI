from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..config import settings
from ..database import get_db
from ..models import User, ChatMessage
from ..schemas import ChatRequest, ChatMessageOut
from ..services.ai_assistant import generate_ai_reply

router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])


@router.get("/status")
def ai_status(current_user: User = Depends(get_current_user)):
    configured = bool(settings.OPENAI_API_KEY)
    return {
        "mode": "openai" if configured else "fallback",
        "model": settings.OPENAI_MODEL if configured else "TradeMind Demo Intelligence",
        "configured": configured,
    }


@router.get("/history", response_model=List[ChatMessageOut])
def get_chat_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.asc())
        .limit(100)
        .all()
    )


@router.post("/chat", response_model=ChatMessageOut)
def chat_with_ai(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    history = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )

    user_msg = ChatMessage(
        user_id=current_user.id,
        role="user",
        content=payload.message.strip(),
        mode="user",
    )
    db.add(user_msg)
    db.commit()

    reply_text, mode = generate_ai_reply(db, current_user, payload.message.strip(), history)

    assistant_msg = ChatMessage(
        user_id=current_user.id,
        role="assistant",
        content=reply_text,
        mode=mode,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)
    return assistant_msg


@router.delete("/history")
def clear_chat_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).delete()
    db.commit()
    return {"message": "Conversation history cleared"}
