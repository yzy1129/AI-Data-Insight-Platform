from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session
from .database import get_db
from .models.user import User
from .models.dataset import Dataset
from .utils.security import get_current_user


def get_owned_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dataset:
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")
    return dataset
