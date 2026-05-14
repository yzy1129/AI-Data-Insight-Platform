import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset
from ..models.report import Report
from ..utils.security import get_current_user

router = APIRouter(prefix="/sharing", tags=["分享"])


@router.post("/datasets/{dataset_id}/share")
def create_share_link(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    if not dataset.share_token:
        dataset.share_token = uuid.uuid4().hex
        db.commit()

    return {"share_token": dataset.share_token, "share_url": f"/shared/dataset/{dataset.share_token}"}


@router.delete("/datasets/{dataset_id}/share")
def revoke_share_link(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    dataset.share_token = None
    db.commit()
    return {"message": "分享链接已撤销"}


@router.get("/shared/dataset/{token}")
def get_shared_dataset(
    token: str,
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(Dataset.share_token == token).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="分享链接无效或已过期")

    return {
        "id": dataset.id,
        "name": dataset.name,
        "description": dataset.description,
        "file_type": dataset.file_type,
        "row_count": dataset.row_count,
        "column_count": dataset.column_count,
        "stats": dataset.stats,
        "column_info": dataset.column_info,
        "created_at": str(dataset.created_at),
    }


@router.post("/reports/{report_id}/share")
def create_report_share(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(Report.id == report_id, Report.owner_id == current_user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="报告不存在")

    if not report.share_token:
        report.share_token = uuid.uuid4().hex
        db.commit()

    return {"share_token": report.share_token, "share_url": f"/shared/report/{report.share_token}"}


@router.get("/shared/report/{token}")
def get_shared_report(
    token: str,
    db: Session = Depends(get_db),
):
    report = db.query(Report).filter(Report.share_token == token).first()
    if not report:
        raise HTTPException(status_code=404, detail="分享链接无效或已过期")

    return {
        "id": report.id,
        "title": report.title,
        "content": report.content,
        "report_type": report.report_type,
        "chart_configs": report.chart_configs,
        "status": report.status,
        "created_at": str(report.created_at),
    }
