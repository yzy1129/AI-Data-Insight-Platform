from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func as sql_func
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset
from ..models.report import Report
from ..models.audit_log import AuditLog
from ..utils.security import get_current_user

router = APIRouter(prefix="/admin", tags=["管理后台"])


class RoleUpdateRequest(BaseModel):
    is_admin: bool


def require_admin(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="无权限，仅管理员可访问")
    return current_user


@router.get("/dashboard")
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    total_users = db.query(sql_func.count(User.id)).scalar()
    total_datasets = db.query(sql_func.count(Dataset.id)).scalar()
    total_reports = db.query(sql_func.count(Report.id)).scalar()
    active_users = db.query(sql_func.count(User.id)).filter(User.is_active == True).scalar()

    total_rows = db.query(sql_func.sum(Dataset.row_count)).scalar() or 0
    total_file_size = db.query(sql_func.sum(Dataset.file_size)).scalar() or 0

    recent_logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(50).all()

    return {
        "stats": {
            "total_users": total_users,
            "active_users": active_users,
            "total_datasets": total_datasets,
            "total_reports": total_reports,
            "total_rows": int(total_rows),
            "total_file_size": int(total_file_size),
        },
        "recent_logs": [
            {
                "id": log.id,
                "user_id": log.user_id,
                "action": log.action,
                "resource_type": log.resource_type,
                "resource_id": log.resource_id,
                "detail": log.detail,
                "created_at": str(log.created_at),
            }
            for log in recent_logs
        ],
    }


@router.get("/users")
def admin_list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    users = db.query(User).all()
    result = []
    for u in users:
        ds_count = db.query(sql_func.count(Dataset.id)).filter(Dataset.owner_id == u.id).scalar()
        rp_count = db.query(sql_func.count(Report.id)).filter(Report.owner_id == u.id).scalar()
        result.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "is_admin": u.is_admin,
            "is_active": u.is_active,
            "dataset_count": ds_count,
            "report_count": rp_count,
            "created_at": str(u.created_at),
        })
    return result


@router.put("/users/{user_id}/toggle-active")
def toggle_user_active(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="不能禁用自己")

    user.is_active = not user.is_active
    db.commit()
    return {"id": user.id, "is_active": user.is_active}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="不能删除自己")
    if user.is_admin:
        raise HTTPException(status_code=400, detail="不能删除管理员账户")

    db.delete(user)
    db.commit()
    return {"message": "用户已删除", "id": user_id}


@router.put("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    req: RoleUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="不能修改自己的角色")

    user.is_admin = req.is_admin
    db.commit()
    return {"id": user.id, "is_admin": user.is_admin}


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    total = db.query(sql_func.count(AuditLog.id)).scalar()
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "total": total,
        "logs": [
            {
                "id": log.id,
                "user_id": log.user_id,
                "action": log.action,
                "resource_type": log.resource_type,
                "resource_id": log.resource_id,
                "detail": log.detail,
                "ip_address": log.ip_address,
                "created_at": str(log.created_at),
            }
            for log in logs
        ],
    }


@router.get("/datasets")
def admin_list_datasets(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    total = db.query(sql_func.count(Dataset.id)).scalar()
    datasets = db.query(Dataset).order_by(Dataset.created_at.desc()).offset(offset).limit(limit).all()

    result = []
    for ds in datasets:
        owner = db.query(User).filter(User.id == ds.owner_id).first()
        result.append({
            "id": ds.id,
            "name": ds.name,
            "description": ds.description,
            "file_type": ds.file_type,
            "file_size": ds.file_size,
            "row_count": ds.row_count,
            "column_count": ds.column_count,
            "version": ds.version,
            "status": ds.status,
            "owner_id": ds.owner_id,
            "owner_name": owner.username if owner else None,
            "created_at": str(ds.created_at) if ds.created_at else None,
            "updated_at": str(ds.updated_at) if ds.updated_at else None,
        })

    return {"total": total, "datasets": result}


@router.get("/reports")
def admin_list_reports(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    total = db.query(sql_func.count(Report.id)).scalar()
    reports = db.query(Report).order_by(Report.created_at.desc()).offset(offset).limit(limit).all()

    result = []
    for rp in reports:
        owner = db.query(User).filter(User.id == rp.owner_id).first()
        result.append({
            "id": rp.id,
            "title": rp.title,
            "report_type": rp.report_type,
            "dataset_id": rp.dataset_id,
            "status": rp.status,
            "owner_id": rp.owner_id,
            "owner_name": owner.username if owner else None,
            "created_at": str(rp.created_at) if rp.created_at else None,
        })

    return {"total": total, "reports": result}


@router.get("/system-info")
def get_system_info(
    current_user: User = Depends(require_admin),
):
    import platform
    import psutil
    import os

    try:
        cpu_percent = psutil.cpu_percent(interval=1)
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage("/")
        return {
            "platform": platform.system(),
            "platform_version": platform.version(),
            "python_version": platform.python_version(),
            "cpu_count": psutil.cpu_count(),
            "cpu_percent": cpu_percent,
            "memory_total": memory.total,
            "memory_used": memory.used,
            "memory_percent": memory.percent,
            "disk_total": disk.total,
            "disk_used": disk.used,
            "disk_percent": disk.percent,
        }
    except ImportError:
        return {
            "platform": platform.system(),
            "platform_version": platform.version(),
            "python_version": platform.python_version(),
            "note": "Install psutil for detailed system metrics",
        }
