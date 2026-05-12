import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from pydantic import BaseModel
from ..database import get_db, SessionLocal
from ..models.user import User
from ..models.notification import Notification
from ..schemas.user import UserResponse
from ..config import get_settings
from ..services.notification_service import manager
from ..utils.security import get_current_user

router = APIRouter(tags=["通知"])
settings = get_settings()


def _verify_ws_token(token: str) -> str | None:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload.get("sub")
    except JWTError:
        return None


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    username = _verify_ws_token(token)
    if not username:
        await websocket.close(code=4001)
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.username == username).first()
        if not user:
            await websocket.close(code=4001)
            return
        user_id = user.id
    finally:
        db.close()

    await manager.connect(user_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                msg_type = msg.get("type")
                if msg_type == "ping":
                    await websocket.send_json({"type": "pong"})
                elif msg_type == "mark_read":
                    nid = msg.get("notification_id")
                    if nid:
                        db = SessionLocal()
                        try:
                            n = db.query(Notification).filter(
                                Notification.id == nid,
                                Notification.user_id == user_id,
                            ).first()
                            if n:
                                n.is_read = True
                                db.commit()
                        finally:
                            db.close()
                elif msg_type == "mark_all_read":
                    db = SessionLocal()
                    try:
                        db.query(Notification).filter(
                            Notification.user_id == user_id,
                            Notification.is_read == False,
                        ).update({"is_read": True})
                        db.commit()
                    finally:
                        db.close()
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        await manager.disconnect(user_id, websocket)
    except Exception:
        await manager.disconnect(user_id, websocket)


class NotificationResponse(BaseModel):
    id: int
    title: str
    content: str
    type: str
    is_read: bool
    link: str | None = None
    created_at: str | None = None

    class Config:
        from_attributes = True


@router.get("/notifications", response_model=list[NotificationResponse])
def list_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        NotificationResponse(
            id=n.id,
            title=n.title,
            content=n.content,
            type=n.type,
            is_read=n.is_read,
            link=n.link,
            created_at=str(n.created_at) if n.created_at else None,
        )
        for n in notifications
    ]


@router.get("/notifications/unread-count")
def unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)
        .count()
    )
    return {"count": count}


@router.put("/notifications/{notification_id}/read")
def mark_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    n = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id,
    ).first()
    if n:
        n.is_read = True
        db.commit()
    return {"message": "ok"}


@router.put("/notifications/read-all")
def mark_all_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False,
    ).update({"is_read": True})
    db.commit()
    return {"message": "ok"}


async def create_notification(
    db: Session,
    user_id: int,
    title: str,
    content: str,
    notification_type: str = "info",
    link: str | None = None,
):
    n = Notification(
        user_id=user_id,
        title=title,
        content=content,
        type=notification_type,
        link=link,
    )
    db.add(n)
    db.commit()
    db.refresh(n)

    await manager.send_to_user(user_id, {
        "type": "notification",
        "data": {
            "id": n.id,
            "title": n.title,
            "content": n.content,
            "type": n.type,
            "is_read": False,
            "link": n.link,
            "created_at": str(n.created_at) if n.created_at else None,
        },
    })
    return n
