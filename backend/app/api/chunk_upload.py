import os
import uuid
import hashlib
import shutil
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset, DatasetColumn
from ..models.audit_log import AuditLog
from ..schemas.dataset import DatasetResponse
from ..utils.security import get_current_user
from ..config import get_settings

router = APIRouter(prefix="/upload", tags=["分片上传"])
settings = get_settings()

CHUNK_SIZE = 2 * 1024 * 1024  # 2MB
MAX_FILE_SIZE = 500 * 1024 * 1024  # 500MB


class UploadInitRequest(BaseModel):
    file_name: str
    file_size: int
    file_hash: str
    chunk_count: int
    name: Optional[str] = None
    description: Optional[str] = None


class UploadInitResponse(BaseModel):
    upload_id: str
    chunk_count: int
    uploaded_chunks: list[int]


class MergeRequest(BaseModel):
    upload_id: str
    file_name: str
    file_hash: str
    name: Optional[str] = None
    description: Optional[str] = None


def _get_chunk_dir(upload_id: str, user_id: int) -> str:
    return os.path.join(settings.UPLOAD_DIR, "chunks", str(user_id), upload_id)


def _log_action(db: Session, user_id: int, action: str, resource_type: str = None, resource_id: int = None, detail: str = None, ip: str = None):
    log = AuditLog(
        user_id=user_id, action=action, resource_type=resource_type,
        resource_id=resource_id, detail=detail, ip_address=ip,
    )
    db.add(log)


@router.post("/init", response_model=UploadInitResponse)
def init_upload(
    req: UploadInitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ext = req.file_name.rsplit(".", 1)[-1].lower()
    if ext not in ("csv", "xlsx", "xls"):
        raise HTTPException(status_code=400, detail="仅支持 CSV / Excel 文件")
    if req.file_size > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail=f"文件大小不能超过 {MAX_FILE_SIZE // (1024*1024)} MB")

    upload_id = uuid.uuid4().hex
    chunk_dir = _get_chunk_dir(upload_id, current_user.id)
    os.makedirs(chunk_dir, exist_ok=True)

    return UploadInitResponse(
        upload_id=upload_id,
        chunk_count=req.chunk_count,
        uploaded_chunks=[],
    )


@router.post("/chunk")
async def upload_chunk(
    upload_id: str = Form(...),
    chunk_index: int = Form(...),
    chunk: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    chunk_dir = _get_chunk_dir(upload_id, current_user.id)
    if not os.path.exists(chunk_dir):
        raise HTTPException(status_code=400, detail="上传会话不存在，请重新初始化")

    chunk_path = os.path.join(chunk_dir, f"{chunk_index:06d}")
    content = await chunk.read()
    with open(chunk_path, "wb") as f:
        f.write(content)

    return {"chunk_index": chunk_index, "size": len(content)}


@router.get("/status/{upload_id}")
def upload_status(
    upload_id: str,
    current_user: User = Depends(get_current_user),
):
    chunk_dir = _get_chunk_dir(upload_id, current_user.id)
    if not os.path.exists(chunk_dir):
        return {"uploaded_chunks": []}

    uploaded = []
    for f in sorted(os.listdir(chunk_dir)):
        try:
            uploaded.append(int(f))
        except ValueError:
            pass
    return {"uploaded_chunks": uploaded}


@router.post("/merge", response_model=DatasetResponse)
async def merge_chunks(
    req: MergeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    ext = req.file_name.rsplit(".", 1)[-1].lower()
    if ext not in ("csv", "xlsx", "xls"):
        raise HTTPException(status_code=400, detail="仅支持 CSV / Excel 文件")

    chunk_dir = _get_chunk_dir(req.upload_id, current_user.id)
    if not os.path.exists(chunk_dir):
        raise HTTPException(status_code=400, detail="上传会话不存在")

    chunk_files = sorted(os.listdir(chunk_dir))
    if not chunk_files:
        raise HTTPException(status_code=400, detail="没有找到分片文件")

    upload_dir = os.path.join(settings.UPLOAD_DIR, str(current_user.id))
    os.makedirs(upload_dir, exist_ok=True)
    file_id = uuid.uuid4().hex
    save_name = f"{file_id}.{ext}"
    file_path = os.path.join(upload_dir, save_name)

    md5 = hashlib.md5()
    with open(file_path, "wb") as outfile:
        for chunk_name in chunk_files:
            chunk_path = os.path.join(chunk_dir, chunk_name)
            with open(chunk_path, "rb") as cf:
                data = cf.read()
                md5.update(data)
                outfile.write(data)

    merged_hash = md5.hexdigest()
    if merged_hash != req.file_hash:
        os.remove(file_path)
        shutil.rmtree(chunk_dir, ignore_errors=True)
        raise HTTPException(status_code=400, detail="文件校验失败，请重新上传")

    try:
        if ext == "csv":
            df = pd.read_csv(file_path, encoding="utf-8-sig")
        else:
            df = pd.read_excel(file_path)
    except Exception as e:
        os.remove(file_path)
        shutil.rmtree(chunk_dir, ignore_errors=True)
        raise HTTPException(status_code=400, detail=f"文件解析失败: {str(e)}")

    df = df.dropna(how="all").drop_duplicates()

    file_size = os.path.getsize(file_path)
    dataset = Dataset(
        name=req.name or req.file_name.rsplit(".", 1)[0],
        description=req.description,
        file_path=file_path,
        file_type=ext,
        file_size=file_size,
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

    _log_action(db, current_user.id, "upload_dataset", "dataset", dataset.id, f"分片上传数据集: {dataset.name}", request.client.host if request and request.client else None)
    db.commit()
    db.refresh(dataset)

    shutil.rmtree(chunk_dir, ignore_errors=True)
    return DatasetResponse.model_validate(dataset)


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
