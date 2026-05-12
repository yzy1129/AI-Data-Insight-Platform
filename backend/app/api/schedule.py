from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset
from ..models.report import Report
from ..models.schedule import ScheduledTask
from ..utils.security import get_current_user
from ..services.analysis_service import AnalysisService
from ..services.ai_service import AIService

router = APIRouter(prefix="/schedule", tags=["定时任务"])
analysis_svc = AnalysisService()


class ScheduleRequest(BaseModel):
    dataset_id: int
    task_type: str = "auto_report"
    name: Optional[str] = None
    interval_hours: int = 24


@router.post("")
def create_schedule(
    req: ScheduleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    next_run = datetime.utcnow() + timedelta(hours=req.interval_hours)
    task = ScheduledTask(
        name=req.name or f"{dataset.name} - 定时分析",
        task_type=req.task_type,
        dataset_id=dataset.id,
        owner_id=current_user.id,
        config={"interval_hours": req.interval_hours},
        next_run=next_run,
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    return {
        "id": task.id, "name": task.name, "task_type": task.task_type,
        "dataset_id": task.dataset_id, "is_active": task.is_active,
        "next_run": str(task.next_run), "created_at": str(task.created_at),
    }


@router.get("")
def list_schedules(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tasks = db.query(ScheduledTask).filter(ScheduledTask.owner_id == current_user.id).all()
    return [
        {
            "id": t.id, "name": t.name, "task_type": t.task_type,
            "dataset_id": t.dataset_id, "is_active": t.is_active,
            "last_run": str(t.last_run) if t.last_run else None,
            "next_run": str(t.next_run) if t.next_run else None,
            "created_at": str(t.created_at),
        }
        for t in tasks
    ]


@router.put("/{task_id}/toggle")
def toggle_schedule(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(ScheduledTask).filter(ScheduledTask.id == task_id, ScheduledTask.owner_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")

    task.is_active = not task.is_active
    db.commit()
    return {"id": task.id, "is_active": task.is_active}


@router.delete("/{task_id}")
def delete_schedule(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(ScheduledTask).filter(ScheduledTask.id == task_id, ScheduledTask.owner_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    db.delete(task)
    db.commit()
    return {"message": "删除成功"}


@router.post("/{task_id}/run")
async def run_schedule_now(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(ScheduledTask).filter(ScheduledTask.id == task_id, ScheduledTask.owner_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")

    dataset = db.query(Dataset).filter(Dataset.id == task.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
    stats = analysis_svc.descriptive_stats(df)
    anomalies = analysis_svc.detect_anomalies(df)

    summary_lines = [
        f"数据集: {dataset.name}", f"行数: {dataset.row_count}", f"列数: {dataset.column_count}",
    ]
    for col_name, col_stats in stats.get("columns", {}).items():
        line = f"  - {col_name}: "
        if "mean" in col_stats:
            line += f"均值={col_stats['mean']:.2f}"
        else:
            line += f"唯一值={col_stats['unique_count']}"
        summary_lines.append(line)

    data_summary = "\n".join(summary_lines)
    content = await AIService.generate_report(data_summary)
    charts = analysis_svc.auto_charts(df)

    report = Report(
        title=f"{dataset.name} - 定时分析报告",
        content=content,
        report_type="scheduled",
        chart_configs=charts,
        dataset_id=dataset.id,
        owner_id=current_user.id,
        status="completed",
    )
    db.add(report)

    task.last_run = datetime.utcnow()
    interval = task.config.get("interval_hours", 24) if task.config else 24
    task.next_run = datetime.utcnow() + timedelta(hours=interval)
    db.commit()
    db.refresh(report)

    return {"message": "报告已生成", "report_id": report.id}
