from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime


class DatasetResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    file_type: str
    file_size: int
    row_count: int
    column_count: int
    version: int
    status: str
    stats: Optional[Dict[str, Any]] = None
    column_info: Optional[List[Dict[str, Any]]] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DatasetColumnResponse(BaseModel):
    id: int
    name: str
    dtype: str
    null_count: int
    unique_count: int
    mean: Optional[float] = None
    std: Optional[float] = None
    min_val: Optional[str] = None
    max_val: Optional[str] = None
    median: Optional[float] = None

    class Config:
        from_attributes = True


class ChartDataRequest(BaseModel):
    dataset_id: int
    chart_type: str
    x_column: Optional[str] = None
    y_column: Optional[str] = None
    group_column: Optional[str] = None
    filters: Optional[Dict[str, Any]] = None
