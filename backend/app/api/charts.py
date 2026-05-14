from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, Dict, Any
from ..database import get_db
from ..models.user import User
from ..models.chart import SavedChart
from ..utils.security import get_current_user

router = APIRouter(prefix="/charts", tags=["图表管理"])


class SaveChartRequest(BaseModel):
    title: str
    chart_type: str
    chart_config: Dict[str, Any]
    dataset_id: int
    is_favorite: int = 0


@router.post("")
def save_chart(
    req: SaveChartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    chart = SavedChart(
        title=req.title,
        chart_type=req.chart_type,
        chart_config=req.chart_config,
        dataset_id=req.dataset_id,
        owner_id=current_user.id,
        is_favorite=req.is_favorite,
    )
    db.add(chart)
    db.commit()
    db.refresh(chart)
    return {
        "id": chart.id,
        "title": chart.title,
        "chart_type": chart.chart_type,
        "chart_config": chart.chart_config,
        "dataset_id": chart.dataset_id,
        "is_favorite": chart.is_favorite,
        "created_at": str(chart.created_at),
    }


@router.get("")
def list_charts(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from sqlalchemy import func as sql_func
    total = db.query(sql_func.count(SavedChart.id)).filter(SavedChart.owner_id == current_user.id).scalar()
    charts = db.query(SavedChart).filter(SavedChart.owner_id == current_user.id).order_by(SavedChart.created_at.desc()).offset(offset).limit(limit).all()
    return {
        "total": total,
        "charts": [
            {
                "id": c.id,
                "title": c.title,
                "chart_type": c.chart_type,
                "chart_config": c.chart_config,
                "dataset_id": c.dataset_id,
                "is_favorite": c.is_favorite,
                "created_at": str(c.created_at),
            }
            for c in charts
        ],
    }


@router.put("/{chart_id}/favorite")
def toggle_favorite(
    chart_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    chart = db.query(SavedChart).filter(SavedChart.id == chart_id, SavedChart.owner_id == current_user.id).first()
    if not chart:
        raise HTTPException(status_code=404, detail="图表不存在")
    chart.is_favorite = 1 if chart.is_favorite == 0 else 0
    db.commit()
    return {"id": chart.id, "is_favorite": chart.is_favorite}


@router.delete("/{chart_id}")
def delete_chart(
    chart_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    chart = db.query(SavedChart).filter(SavedChart.id == chart_id, SavedChart.owner_id == current_user.id).first()
    if not chart:
        raise HTTPException(status_code=404, detail="图表不存在")
    db.delete(chart)
    db.commit()
    return {"message": "删除成功"}
