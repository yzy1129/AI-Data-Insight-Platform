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
    ds_subq = db.query(Dataset.owner_id, sql_func.count(Dataset.id).label("ds_count")).group_by(Dataset.owner_id).subquery()
    rp_subq = db.query(Report.owner_id, sql_func.count(Report.id).label("rp_count")).group_by(Report.owner_id).subquery()

    users = db.query(
        User,
        sql_func.coalesce(ds_subq.c.ds_count, 0).label("dataset_count"),
        sql_func.coalesce(rp_subq.c.rp_count, 0).label("report_count"),
    ).outerjoin(ds_subq, User.id == ds_subq.c.owner_id
    ).outerjoin(rp_subq, User.id == rp_subq.c.owner_id
    ).all()

    return [
        {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "is_admin": u.is_admin,
            "is_active": u.is_active,
            "dataset_count": ds_count,
            "report_count": rp_count,
            "created_at": str(u.created_at),
        }
        for u, ds_count, rp_count in users
    ]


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
    results = db.query(Dataset, User.username).outerjoin(User, Dataset.owner_id == User.id).order_by(Dataset.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "total": total,
        "datasets": [
            {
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
                "owner_name": owner_name,
                "created_at": str(ds.created_at) if ds.created_at else None,
                "updated_at": str(ds.updated_at) if ds.updated_at else None,
            }
            for ds, owner_name in results
        ],
    }


@router.get("/reports")
def admin_list_reports(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    total = db.query(sql_func.count(Report.id)).scalar()
    results = db.query(Report, User.username).outerjoin(User, Report.owner_id == User.id).order_by(Report.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "total": total,
        "reports": [
            {
                "id": rp.id,
                "title": rp.title,
                "report_type": rp.report_type,
                "dataset_id": rp.dataset_id,
                "status": rp.status,
                "owner_id": rp.owner_id,
                "owner_name": owner_name,
                "created_at": str(rp.created_at) if rp.created_at else None,
            }
            for rp, owner_name in results
        ],
    }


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
