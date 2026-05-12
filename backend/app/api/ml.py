from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from ..database import get_db
from ..models.user import User
from ..models.dataset import Dataset
from ..utils.security import get_current_user
from ..services.ml_service import MLService
from ..services.analysis_service import AnalysisService

router = APIRouter(prefix="/ml", tags=["机器学习"])
analysis_svc = AnalysisService()


class ClusteringRequest(BaseModel):
    dataset_id: int
    features: List[str]
    n_clusters: int = 3
    algorithm: str = "kmeans"
    eps: float = 0.5
    min_samples: int = 5


class RegressionRequest(BaseModel):
    dataset_id: int
    feature_cols: List[str]
    target_col: str
    model_type: str = "linear"


class ClassificationRequest(BaseModel):
    dataset_id: int
    feature_cols: List[str]
    target_col: str


class PCARequest(BaseModel):
    dataset_id: int
    features: List[str]
    n_components: int = 2


@router.get("/datasets/{dataset_id}/columns")
def get_ml_columns(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type, nrows=100)
    return {
        "numeric": MLService.get_numeric_columns(df),
        "categorical": MLService.get_categorical_columns(df),
        "all": df.columns.tolist(),
    }


@router.post("/clustering")
def run_clustering(
    req: ClusteringRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)

    if req.algorithm == "dbscan":
        result = MLService.dbscan_clustering(df, req.features, req.eps, req.min_samples)
    else:
        result = MLService.kmeans_clustering(df, req.features, req.n_clusters)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/regression")
def run_regression(
    req: RegressionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)

    if req.model_type == "random_forest":
        result = MLService.random_forest_regression(df, req.feature_cols, req.target_col)
    else:
        result = MLService.linear_regression(df, req.feature_cols, req.target_col)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/classification")
def run_classification(
    req: ClassificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
    result = MLService.classification(df, req.feature_cols, req.target_col)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/pca")
def run_pca(
    req: PCARequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id, Dataset.owner_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")

    df = analysis_svc.load_dataset(dataset.file_path, dataset.file_type)
    result = MLService.pca_analysis(df, req.features, req.n_components)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result
