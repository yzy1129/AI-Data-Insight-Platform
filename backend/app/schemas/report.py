from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime


class ReportCreate(BaseModel):
    dataset_id: int
    title: Optional[str] = None
    report_type: str = "auto"
    question: Optional[str] = None


class ReportResponse(BaseModel):
    id: int
    title: str
    content: Optional[str] = None
    report_type: str
    chart_configs: Optional[List[Dict[str, Any]]] = None
    dataset_id: int
    status: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
