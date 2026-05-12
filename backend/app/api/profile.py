import os
import uuid
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from ..database import get_db
from ..models.user import User
from ..models.audit_log import AuditLog
from ..schemas.user import UserResponse
from ..utils.security import get_current_user, verify_password, get_password_hash
from ..config import get_settings

router = APIRouter(prefix="/profile", tags=["个人中心"])
settings = get_settings()

AVATAR_MAX_SIZE = 10 * 1024 * 1024  # 10MB
AVATAR_DIR = os.path.join("uploads", "avatars")


class UpdateEmailRequest(BaseModel):
    new_email: str
    password: str


class UpdatePasswordRequest(BaseModel):
    old_password: str
    new_password: str


def _log_action(db: Session, user_id: int, action: str, resource_type: str = None, resource_id: int = None, detail: str = None, ip: str = None):
    log = AuditLog(
        user_id=user_id, action=action, resource_type=resource_type,
        resource_id=resource_id, detail=detail, ip_address=ip,
    )
    db.add(log)
    db.commit()


@router.get("/me", response_model=UserResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@router.post("/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="请选择文件")

    ext = file.filename.rsplit(".", 1)[-1].lower()
    if ext not in ("jpg", "jpeg", "png", "gif", "webp"):
        raise HTTPException(status_code=400, detail="仅支持 JPG/PNG/GIF/WEBP 格式")

    content = await file.read()
    if len(content) > AVATAR_MAX_SIZE:
        raise HTTPException(status_code=400, detail="头像大小不能超过 10MB")

    os.makedirs(AVATAR_DIR, exist_ok=True)

    if current_user.avatar and current_user.avatar.startswith("/uploads/avatars/"):
        old_path = current_user.avatar.lstrip("/")
        if os.path.exists(old_path):
            os.remove(old_path)

    file_name = f"{current_user.id}_{uuid.uuid4().hex}.{ext}"
    file_path = os.path.join(AVATAR_DIR, file_name)
    with open(file_path, "wb") as f:
        f.write(content)

    avatar_url = f"/uploads/avatars/{file_name}"
    current_user.avatar = avatar_url
    db.commit()
    db.refresh(current_user)

    _log_action(db, current_user.id, "update_avatar", "user", current_user.id, "更新头像", request.client.host if request and request.client else None)

    return {"avatar": avatar_url, "message": "头像更新成功"}


@router.put("/email")
def update_email(
    req: UpdateEmailRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    if not verify_password(req.password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="密码错误")

    existing = db.query(User).filter(User.email == req.new_email, User.id != current_user.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="该邮箱已被使用")

    current_user.email = req.new_email
    db.commit()

    _log_action(db, current_user.id, "update_email", "user", current_user.id, f"更新邮箱为: {req.new_email}", request.client.host if request and request.client else None)

    return {"message": "邮箱更新成功"}


@router.put("/password")
def update_password(
    req: UpdatePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    if not verify_password(req.old_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="原密码错误")

    current_user.hashed_password = get_password_hash(req.new_password)
    db.commit()

    _log_action(db, current_user.id, "update_password", "user", current_user.id, "修改密码", request.client.host if request and request.client else None)

    return {"message": "密码修改成功"}
