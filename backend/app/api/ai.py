from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
import json
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset
from ..models.report import Report
from ..schemas.report import ReportCreate, ReportResponse
from ..utils.security import get_current_user
from ..services.analysis_service import AnalysisService
from ..services.ai_service import AIService

router = APIRouter(prefix="/ai", tags=["AI分析"])
analysis_svc = AnalysisService()


@router.post("/reports", response_model=ReportResponse)
async def create_report(
    req: ReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
    stats = analysis_svc.descriptive_stats(df)
    anomalies = analysis_svc.detect_anomalies(df)

    data_summary = _build_summary(dataset, stats, anomalies)

    report = Report(
        title=req.title or f"{dataset.name} - 数据分析报告",
        report_type=req.report_type,
        dataset_id=dataset.id,
        owner_id=current_user.id,
        status="generating",
    )
    db.add(report)
    db.flush()

    content = await AIService.generate_report(data_summary, req.question)

    charts = analysis_svc.auto_charts(df)

    report.content = content
    report.chart_configs = charts
    report.status = "completed"
    db.commit()
    db.refresh(report)
    return ReportResponse.model_validate(report)


@router.get("/reports")
def list_reports(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from sqlalchemy import func as sql_func
    total = db.query(sql_func.count(Report.id)).filter(Report.owner_id == current_user.id).scalar()
    reports = db.query(Report).filter(Report.owner_id == current_user.id).order_by(Report.created_at.desc()).offset(offset).limit(limit).all()
    return {"total": total, "reports": [ReportResponse.model_validate(r) for r in reports]}


@router.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(Report.id == report_id, Report.owner_id == current_user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="报告不存在")
    return ReportResponse.model_validate(report)


@router.delete("/reports/{report_id}")
def delete_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(Report.id == report_id, Report.owner_id == current_user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="报告不存在")
    db.delete(report)
    db.commit()
    return {"message": "删除成功"}


class ChatRequest(BaseModel):
    dataset_id: int
    message: str
    history: Optional[List[dict]] = None


@router.post("/chat")
async def chat_with_data(
    req: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
    stats = analysis_svc.descriptive_stats(df)
    data_summary = _build_summary(dataset, stats, [])

    reply = await AIService.chat_with_data(data_summary, req.message, req.history)
    return {"reply": reply}


def _build_summary(dataset, stats, anomalies) -> str:
    lines = [
        f"数据集名称: {dataset.name}",
        f"文件类型: {dataset.file_type}",
        f"行数: {dataset.row_count}",
        f"列数: {dataset.column_count}",
        "",
        "各列统计信息:",
    ]
    for col_name, col_stats in stats.get("columns", {}).items():
        line = f"  - {col_name} ({col_stats['dtype']}): "
        if "mean" in col_stats:
            line += f"均值={col_stats['mean']:.2f}, 标准差={col_stats['std']:.2f}, 最小={col_stats['min']}, 最大={col_stats['max']}"
        else:
            line += f"唯一值={col_stats['unique_count']}, 空值={col_stats['null_count']}"
        lines.append(line)

    if anomalies:
        lines.append("")
        lines.append("异常值检测:")
        for a in anomalies:
            lines.append(f"  - {a['column']}: {a['outlier_count']}个异常值 ({a['percentage']}%)")

    return "\n".join(lines)


@router.post("/reports/stream")
async def create_report_stream(
    req: ReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
    stats = analysis_svc.descriptive_stats(df)
    anomalies = analysis_svc.detect_anomalies(df)
    data_summary = _build_summary(dataset, stats, anomalies)

    report = Report(
        title=req.title or f"{dataset.name} - 数据分析报告",
        report_type=req.report_type,
        dataset_id=dataset.id,
        owner_id=current_user.id,
        status="generating",
    )
    db.add(report)
    db.flush()
    report_id = report.id

    charts = analysis_svc.auto_charts(df)

    async def event_stream():
        full_content = ""
        async for chunk in AIService.generate_report_stream(data_summary, req.question):
            full_content += chunk
            yield f"data: {json.dumps({'type': 'chunk', 'content': chunk}, ensure_ascii=False)}\n\n"

        report.content = full_content
        report.chart_configs = charts
        report.status = "completed"
        db.commit()

        yield f"data: {json.dumps({'type': 'done', 'report_id': report_id, 'title': report.title, 'chart_configs': charts}, ensure_ascii=False)}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.post("/chat/stream")
async def chat_with_data_stream(
    req: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
    stats = analysis_svc.descriptive_stats(df)
    data_summary = _build_summary(dataset, stats, [])

    async def event_stream():
        async for chunk in AIService.chat_with_data_stream(data_summary, req.message, req.history):
            yield f"data: {json.dumps({'type': 'chunk', 'content': chunk}, ensure_ascii=False)}\n\n"
        yield f"data: {json.dumps({'type': 'done'}, ensure_ascii=False)}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")
