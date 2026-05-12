from .user import *
from .dataset import *
from .report import *

from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime


class SavedChartResponse(BaseModel):
    id: int
    title: str
    chart_type: str
    chart_config: Dict[str, Any]
    dataset_id: int
    is_favorite: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AuditLogResponse(BaseModel):
    id: int
    user_id: int
    action: str
    resource_type: Optional[str] = None
    resource_id: Optional[int] = None
    detail: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ScheduledTaskResponse(BaseModel):
    id: int
    name: str
    task_type: str
    dataset_id: int
    is_active: bool
    last_run: Optional[datetime] = None
    next_run: Optional[datetime] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
