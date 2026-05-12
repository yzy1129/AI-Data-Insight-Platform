from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from pydantic import BaseModel, field_validator
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset
from ..schemas.dataset import ChartDataRequest
from ..utils.security import get_current_user
from ..services.analysis_service import AnalysisService

router = APIRouter(prefix="/analysis", tags=["数据分析"])
svc = AnalysisService()


@router.get("/datasets/{dataset_id}/stats")
def get_stats(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    stats = svc.descriptive_stats(df)
    anomalies = svc.detect_anomalies(df)
    return {"stats": stats, "anomalies": anomalies}


@router.post("/chart")
def get_chart_data(
    req: ChartDataRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    try:
        chart_data = svc.generate_chart_data(df, req.chart_type, req.x_column, req.y_column, req.group_column)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"chart_type": req.chart_type, "data": chart_data}


@router.get("/datasets/{dataset_id}/auto-charts")
def get_auto_charts(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    charts = svc.auto_charts(df)
    return {"charts": charts}


@router.get("/datasets/{dataset_id}/columns")
def get_columns(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type, nrows=5)
    numeric_cols = df.select_dtypes(include=["number"]).columns.tolist()
    categorical_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()
    all_cols = df.columns.tolist()

    return {
        "all": all_cols,
        "numeric": numeric_cols,
        "categorical": categorical_cols,
    }


class CorrelationRequest(BaseModel):
    dataset_id: int
    method: str = "pearson"
    columns: Optional[List[str]] = None

    @field_validator("method")
    @classmethod
    def validate_method(cls, v: str) -> str:
        if v not in ("pearson", "spearman", "kendall"):
            raise ValueError("method must be one of: pearson, spearman, kendall")
        return v


@router.post("/correlation")
def get_correlation(
    req: CorrelationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    result = svc.correlation_matrix(df, method=req.method, columns=req.columns)
    return result


@router.get("/datasets/{dataset_id}/quality")
def get_data_quality(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    result = svc.data_quality_score(df)
    return result
