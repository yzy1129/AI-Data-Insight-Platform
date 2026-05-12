import os
import uuid
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset
from ..models.report import Report
from ..utils.security import get_current_user
from ..services.analysis_service import AnalysisService
from ..services.export_service import ExportService
from ..config import get_settings

router = APIRouter(prefix="/export", tags=["导出"])
settings = get_settings()
analysis_svc = AnalysisService()


class ExportReportRequest(BaseModel):
    report_id: int
    format: str = "pdf"


class ExportDataRequest(BaseModel):
    dataset_id: int
    format: str = "csv"


@router.post("/report")
def export_report(
    req: ExportReportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(Report.id == req.report_id, Report.owner_id == current_user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="报告不存在")

    export_dir = os.path.join(settings.UPLOAD_DIR, "exports")
    os.makedirs(export_dir, exist_ok=True)

    file_id = uuid.uuid4().hex[:12]
    title = report.title or "report"
    safe_title = "".join(c for c in title if c.isalnum() or c in " _-").strip()[:50]

    if req.format == "pdf":
        output_path = os.path.join(export_dir, f"{file_id}.pdf")
        ExportService.export_report_pdf(title, report.content or "", output_path)
        media_type = "application/pdf"
        filename = f"{safe_title}.pdf"
    elif req.format == "word":
        output_path = os.path.join(export_dir, f"{file_id}.docx")
        ExportService.export_report_word(title, report.content or "", output_path)
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        filename = f"{safe_title}.docx"
    else:
        raise HTTPException(status_code=400, detail="不支持的格式，请使用 pdf 或 word")

    return FileResponse(
        path=output_path,
        media_type=media_type,
        filename=filename,
        background=lambda: _cleanup_file(output_path),
    )


@router.post("/data")
def export_data(
    req: ExportDataRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    export_dir = os.path.join(settings.UPLOAD_DIR, "exports")
    os.makedirs(export_dir, exist_ok=True)

    file_id = uuid.uuid4().hex[:12]
    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
    safe_name = "".join(c for c in dataset.name if c.isalnum() or c in " _-").strip()[:50]

    if req.format == "csv":
        output_path = os.path.join(export_dir, f"{file_id}.csv")
        ExportService.export_data_csv(df, output_path)
        media_type = "text/csv"
        filename = f"{safe_name}.csv"
    elif req.format == "excel":
        output_path = os.path.join(export_dir, f"{file_id}.xlsx")
        ExportService.export_data_excel(df, output_path)
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        filename = f"{safe_name}.xlsx"
    else:
        raise HTTPException(status_code=400, detail="不支持的格式，请使用 csv 或 excel")

    return FileResponse(
        path=output_path,
        media_type=media_type,
        filename=filename,
        background=lambda: _cleanup_file(output_path),
    )


def _cleanup_file(path: str):
    try:
        if os.path.exists(path):
            os.remove(path)
    except Exception:
        pass
