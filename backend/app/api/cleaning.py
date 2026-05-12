from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset, DatasetColumn
from ..schemas.dataset import DatasetResponse
from ..utils.security import get_current_user
from ..services.data_cleaning_service import DataCleaningService
from ..services.analysis_service import AnalysisService
import pandas as pd

router = APIRouter(prefix="/cleaning", tags=["数据清洗"])
svc = AnalysisService()
cleaner = DataCleaningService()


class MissingFillRequest(BaseModel):
    dataset_id: int
    strategy: str
    columns: Optional[List[str]] = None
    fill_value: Optional[Any] = None


class DuplicateRemoveRequest(BaseModel):
    dataset_id: int
    columns: Optional[List[str]] = None
    keep: str = "first"


class TypeConvertRequest(BaseModel):
    dataset_id: int
    conversions: Dict[str, str]


class OutlierRemoveRequest(BaseModel):
    dataset_id: int
    columns: Optional[List[str]] = None
    method: str = "iqr"
    factor: float = 1.5


class ColumnRenameRequest(BaseModel):
    dataset_id: int
    mapping: Dict[str, str]


class ColumnDropRequest(BaseModel):
    dataset_id: int
    columns: List[str]


class RowFilterRequest(BaseModel):
    dataset_id: int
    column: str
    operator: str
    value: Any


@router.get("/datasets/{dataset_id}/missing-summary")
def get_missing_summary(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")
    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    return cleaner.get_missing_summary(df)


@router.post("/fill-missing")
def fill_missing(
    req: MissingFillRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    df = cleaner.fill_missing(df, req.strategy, req.columns, req.fill_value)
    row_count, col_count = cleaner.save_cleaned_dataset(df, dataset.file_path, dataset.file_type)

    dataset.row_count = row_count
    dataset.column_count = col_count
    dataset.stats = _compute_basic_stats(df)
    db.commit()

    return {"message": f"缺失值已使用 {req.strategy} 策略填充", "row_count": row_count}


@router.post("/remove-duplicates")
def remove_duplicates(
    req: DuplicateRemoveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    df, removed = cleaner.remove_duplicates(df, req.columns, req.keep)
    row_count, col_count = cleaner.save_cleaned_dataset(df, dataset.file_path, dataset.file_type)

    dataset.row_count = row_count
    dataset.column_count = col_count
    dataset.stats = _compute_basic_stats(df)
    db.commit()

    return {"message": f"已移除 {removed} 行重复数据", "removed": removed, "row_count": row_count}


@router.post("/convert-types")
def convert_types(
    req: TypeConvertRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    df = cleaner.convert_types(df, req.conversions)
    row_count, col_count = cleaner.save_cleaned_dataset(df, dataset.file_path, dataset.file_type)

    dataset.row_count = row_count
    dataset.column_count = col_count
    dataset.column_info = [{"name": col, "dtype": str(df[col].dtype)} for col in df.columns]
    db.commit()

    return {"message": "数据类型转换完成", "row_count": row_count}


@router.post("/remove-outliers")
def remove_outliers(
    req: OutlierRemoveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    df, removed = cleaner.remove_outliers(df, req.columns, req.method, req.factor)
    row_count, col_count = cleaner.save_cleaned_dataset(df, dataset.file_path, dataset.file_type)

    dataset.row_count = row_count
    dataset.column_count = col_count
    dataset.stats = _compute_basic_stats(df)
    db.commit()

    return {"message": f"已移除 {removed} 行异常值", "removed": removed, "row_count": row_count}


@router.post("/rename-columns")
def rename_columns(
    req: ColumnRenameRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    df = cleaner.rename_columns(df, req.mapping)
    row_count, col_count = cleaner.save_cleaned_dataset(df, dataset.file_path, dataset.file_type)

    dataset.row_count = row_count
    dataset.column_count = col_count
    dataset.column_info = [{"name": col, "dtype": str(df[col].dtype)} for col in df.columns]
    db.commit()

    return {"message": "列重命名完成"}


@router.post("/drop-columns")
def drop_columns(
    req: ColumnDropRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    df = cleaner.drop_columns(df, req.columns)
    row_count, col_count = cleaner.save_cleaned_dataset(df, dataset.file_path, dataset.file_type)

    dataset.row_count = row_count
    dataset.column_count = col_count
    dataset.column_info = [{"name": col, "dtype": str(df[col].dtype)} for col in df.columns]
    dataset.stats = _compute_basic_stats(df)
    db.commit()

    return {"message": f"已删除 {len(req.columns)} 列", "row_count": row_count, "column_count": col_count}


@router.post("/filter-rows")
def filter_rows(
    req: RowFilterRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)
    before = len(df)
    df = cleaner.filter_rows(df, req.column, req.operator, req.value)
    row_count, col_count = cleaner.save_cleaned_dataset(df, dataset.file_path, dataset.file_type)

    dataset.row_count = row_count
    dataset.column_count = col_count
    dataset.stats = _compute_basic_stats(df)
    db.commit()

    return {"message": f"已过滤，从 {before} 行减少到 {row_count} 行", "before": before, "after": row_count}


def _compute_basic_stats(df: pd.DataFrame) -> dict:
    stats = {
        "total_rows": len(df),
        "total_columns": len(df.columns),
        "numeric_columns": [],
        "categorical_columns": [],
        "missing_values": {},
    }
    for col in df.columns:
        missing = int(df[col].isnull().sum())
        if missing > 0:
            stats["missing_values"][col] = missing
        if pd.api.types.is_numeric_dtype(df[col]):
            stats["numeric_columns"].append(col)
        else:
            stats["categorical_columns"].append(col)
    return stats
