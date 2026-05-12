import os
import uuid
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from sqlalchemy.orm import Session
from typing import Optional
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset, DatasetColumn
from ..models.audit_log import AuditLog
from ..schemas.dataset import DatasetResponse
from pydantic import BaseModel
from ..utils.security import get_current_user
from ..config import get_settings

router = APIRouter(prefix="/data", tags=["数据管理"])
settings = get_settings()


class CompareRequest(BaseModel):
    dataset_id_1: int
    dataset_id_2: int


def _log_action(db: Session, user_id: int, action: str, resource_type: str = None, resource_id: int = None, detail: str = None, ip: str = None):
    log = AuditLog(
        user_id=user_id, action=action, resource_type=resource_type,
        resource_id=resource_id, detail=detail, ip_address=ip,
    )
    db.add(log)


@router.post("/upload", response_model=DatasetResponse)
async def upload_dataset(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="请选择文件")

    ext = file.filename.rsplit(".", 1)[-1].lower()
    if ext not in ("csv", "xlsx", "xls"):
        raise HTTPException(status_code=400, detail="仅支持 CSV / Excel 文件")

    upload_dir = os.path.join(settings.UPLOAD_DIR, str(current_user.id))
    os.makedirs(upload_dir, exist_ok=True)

    file_id = uuid.uuid4().hex
    save_name = f"{file_id}.{ext}"
    file_path = os.path.join(upload_dir, save_name)

    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    try:
        if ext == "csv":
            df = pd.read_csv(file_path, encoding="utf-8-sig")
        else:
            df = pd.read_excel(file_path)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail=f"文件解析失败: {str(e)}")

    df = df.dropna(how="all").drop_duplicates()

    dataset = Dataset(
        name=name or file.filename.rsplit(".", 1)[0],
        description=description,
        file_path=file_path,
        file_type=ext,
        file_size=len(content),
        row_count=len(df),
        column_count=len(df.columns),
        owner_id=current_user.id,
        status="ready",
        stats=_compute_basic_stats(df),
        column_info=[{"name": col, "dtype": str(df[col].dtype)} for col in df.columns],
    )
    db.add(dataset)
    db.flush()

    for col in df.columns:
        col_data = df[col]
        col_obj = DatasetColumn(
            dataset_id=dataset.id,
            name=col,
            dtype=str(col_data.dtype),
            null_count=int(col_data.isnull().sum()),
            unique_count=int(col_data.nunique()),
        )
        if pd.api.types.is_numeric_dtype(col_data):
            col_obj.mean = float(col_data.mean()) if not col_data.empty else None
            col_obj.std = float(col_data.std()) if not col_data.empty else None
            col_obj.min_val = str(col_data.min())
            col_obj.max_val = str(col_data.max())
            col_obj.median = float(col_data.median()) if not col_data.empty else None
        else:
            col_obj.min_val = str(col_data.min()) if not col_data.empty else None
            col_obj.max_val = str(col_data.max()) if not col_data.empty else None
        db.add(col_obj)

    _log_action(db, current_user.id, "upload_dataset", "dataset", dataset.id, f"上传数据集: {dataset.name}", request.client.host if request and request.client else None)
    db.commit()
    db.refresh(dataset)
    return DatasetResponse.model_validate(dataset)


@router.get("/datasets", response_model=list[DatasetResponse])
def list_datasets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    datasets = db.query(Dataset).filter(Dataset.owner_id == current_user.id).order_by(Dataset.created_at.desc()).all()
    return [DatasetResponse.model_validate(d) for d in datasets]


@router.get("/datasets/{dataset_id}", response_model=DatasetResponse)
def get_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")
    return DatasetResponse.model_validate(dataset)


@router.get("/datasets/{dataset_id}/preview")
def preview_dataset(
    dataset_id: int,
    rows: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    try:
        if dataset.file_type == "csv":
            df = pd.read_csv(dataset.file_path, nrows=rows, encoding="utf-8-sig")
        else:
            df = pd.read_excel(dataset.file_path, nrows=rows)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"读取数据失败: {str(e)}")

    df = df.fillna("")
    return {
        "columns": list(df.columns),
        "data": df.to_dict(orient="records"),
        "total_rows": dataset.row_count,
    }


@router.delete("/datasets/{dataset_id}")
def delete_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    if os.path.exists(dataset.file_path):
        os.remove(dataset.file_path)

    _log_action(db, current_user.id, "delete_dataset", "dataset", dataset.id, f"删除数据集: {dataset.name}", request.client.host if request and request.client else None)
    db.delete(dataset)
    db.commit()
    return {"message": "删除成功"}


@router.get("/datasets/{dataset_id}/versions")
def list_versions(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    versions = db.query(Dataset).filter(
        (Dataset.id == dataset_id) | (Dataset.parent_id == dataset_id)
    ).order_by(Dataset.version.asc()).all()

    return [
        {
            "id": v.id, "version": v.version, "name": v.name,
            "row_count": v.row_count, "column_count": v.column_count,
            "created_at": str(v.created_at), "is_current": v.id == dataset_id,
        }
        for v in versions
    ]


@router.post("/datasets/{dataset_id}/new-version")
async def upload_new_version(
    dataset_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    parent = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not parent:
        raise HTTPException(status_code=404, detail="数据集不存在")

    ext = file.filename.rsplit(".", 1)[-1].lower()
    if ext not in ("csv", "xlsx", "xls"):
        raise HTTPException(status_code=400, detail="仅支持 CSV / Excel 文件")

    upload_dir = os.path.join(settings.UPLOAD_DIR, str(current_user.id))
    os.makedirs(upload_dir, exist_ok=True)
    file_id = uuid.uuid4().hex
    file_path = os.path.join(upload_dir, f"{file_id}.{ext}")

    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    try:
        if ext == "csv":
            df = pd.read_csv(file_path, encoding="utf-8-sig")
        else:
            df = pd.read_excel(file_path)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail=f"文件解析失败: {str(e)}")

    df = df.dropna(how="all").drop_duplicates()

    new_version = parent.version + 1
    new_dataset = Dataset(
        name=parent.name,
        description=f"Version {new_version}",
        file_path=file_path,
        file_type=ext,
        file_size=len(content),
        row_count=len(df),
        column_count=len(df.columns),
        version=new_version,
        parent_id=parent.parent_id or parent.id,
        owner_id=current_user.id,
        status="ready",
        stats=_compute_basic_stats(df),
        column_info=[{"name": col, "dtype": str(df[col].dtype)} for col in df.columns],
    )
    db.add(new_dataset)
    db.commit()
    db.refresh(new_dataset)

    return {
        "id": new_dataset.id,
        "version": new_version,
        "name": new_dataset.name,
        "row_count": new_dataset.row_count,
        "column_count": new_dataset.column_count,
    }


@router.post("/compare")
def compare_datasets(
    dataset_id_1: int,
    dataset_id_2: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    d1 = db.query(Dataset).filter(Dataset.id == dataset_id_1, Dataset.owner_id == current_user.id).first()
    d2 = db.query(Dataset).filter(Dataset.id == dataset_id_2, Dataset.owner_id == current_user.id).first()
    if not d1 or not d2:
        raise HTTPException(status_code=404, detail="数据集不存在")

    from ..services.analysis_service import AnalysisService
    svc = AnalysisService()

    df1 = svc.load_dataset(d1.file_path, d1.file_type)
    df2 = svc.load_dataset(d2.file_path, d2.file_type)

    cols1 = set(df1.columns)
    cols2 = set(df2.columns)
    common_cols = list(cols1 & cols2)
    only_in_1 = list(cols1 - cols2)
    only_in_2 = list(cols2 - cols1)

    numeric_common = [c for c in common_cols if pd.api.types.is_numeric_dtype(df1[c]) and pd.api.types.is_numeric_dtype(df2[c])]

    stat_comparison = []
    for col in numeric_common:
        stat_comparison.append({
            "column": col,
            "dataset_1": {
                "mean": round(float(df1[col].mean()), 4),
                "std": round(float(df1[col].std()), 4),
                "min": float(df1[col].min()),
                "max": float(df1[col].max()),
            },
            "dataset_2": {
                "mean": round(float(df2[col].mean()), 4),
                "std": round(float(df2[col].std()), 4),
                "min": float(df2[col].min()),
                "max": float(df2[col].max()),
            },
            "mean_diff": round(float(df2[col].mean() - df1[col].mean()), 4),
            "mean_diff_pct": round(float((df2[col].mean() - df1[col].mean()) / df1[col].mean() * 100) if df1[col].mean() != 0 else 0, 2),
        })

    return {
        "dataset_1": {"id": d1.id, "name": d1.name, "rows": d1.row_count, "columns": d1.column_count},
        "dataset_2": {"id": d2.id, "name": d2.name, "rows": d2.row_count, "columns": d2.column_count},
        "common_columns": common_cols,
        "only_in_dataset_1": only_in_1,
        "only_in_dataset_2": only_in_2,
        "stat_comparison": stat_comparison,
    }


@router.post("/query")
def sql_query(
    dataset_id: int,
    query: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    from ..services.analysis_service import AnalysisService
    svc = AnalysisService()
    df = svc.load_dataset(dataset.file_path, dataset.file_type)

    dangerous = ["drop", "delete", "update", "insert", "alter", "create", "exec", "truncate"]
    query_lower = query.lower().strip()
    for kw in dangerous:
        if kw in query_lower:
            raise HTTPException(status_code=400, detail="不允许执行修改数据的查询")

    try:
        import pandasql as pds
        result = pds.sqldf(query, {"df": df})
        records = result.head(500).to_dict(orient="records")
        for r in records:
            for k, v in r.items():
                if pd.isna(v):
                    r[k] = None
        return {"columns": result.columns.tolist(), "data": records, "total_rows": len(result)}
    except ImportError:
        try:
            local_ns = {"df": df, "pd": pd}
            result = eval(query, {"__builtins__": {}}, local_ns)
            if isinstance(result, pd.DataFrame):
                records = result.head(500).to_dict(orient="records")
                return {"columns": result.columns.tolist(), "data": records, "total_rows": len(result)}
            else:
                return {"result": str(result)}
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"查询执行失败: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"查询执行失败: {str(e)}")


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
