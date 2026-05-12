from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import pandas as pd
import numpy as np
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset
from ..utils.security import get_current_user
from ..services.analysis_service import AnalysisService

router = APIRouter(prefix="/pivot", tags=["透视分析"])
svc = AnalysisService()


class PivotRequest(BaseModel):
    dataset_id: int
    index_col: str
    columns_col: Optional[str] = None
    values_col: str
    aggfunc: str = "mean"


class AggregateRequest(BaseModel):
    dataset_id: int
    group_by: List[str]
    aggregations: Dict[str, str]


@router.post("/table")
def create_pivot_table(
    req: PivotRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)

    agg_map = {
        "mean": "mean", "sum": "sum", "count": "count",
        "min": "min", "max": "max", "median": "median", "std": "std",
    }
    agg_func = agg_map.get(req.aggfunc, "mean")

    try:
        if req.columns_col:
            pivot = pd.pivot_table(
                df, index=req.index_col, columns=req.columns_col,
                values=req.values_col, aggfunc=agg_func, fill_value=0,
            )
            result = {
                "index": [str(i) for i in pivot.index.tolist()],
                "columns": [str(c) for c in pivot.columns.tolist()],
                "data": [[round(float(v), 4) if isinstance(v, (int, float, np.floating)) else str(v) for v in row] for row in pivot.values.tolist()],
            }
        else:
            grouped = df.groupby(req.index_col)[req.values_col].agg(agg_func)
            result = {
                "index": [str(i) for i in grouped.index.tolist()],
                "columns": [req.values_col],
                "data": [[round(float(v), 4) if isinstance(v, (int, float, np.floating)) else str(v)] for v in grouped.values.tolist()],
            }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"透视表创建失败: {str(e)}")

    return result


@router.post("/aggregate")
def create_aggregation(
    req: AggregateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = svc.load_dataset(dataset.file_path, dataset.file_type)

    try:
        grouped = df.groupby(req.group_by).agg(req.aggregations).reset_index()
        grouped.columns = [c if isinstance(c, str) else "_".join(c).strip("_") for c in grouped.columns]

        records = []
        for _, row in grouped.iterrows():
            record = {}
            for col in grouped.columns:
                val = row[col]
                if isinstance(val, (np.floating, float)):
                    record[col] = round(float(val), 4)
                elif isinstance(val, (np.integer, int)):
                    record[col] = int(val)
                else:
                    record[col] = str(val)
            records.append(record)

        return {"columns": grouped.columns.tolist(), "data": records}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"聚合失败: {str(e)}")
