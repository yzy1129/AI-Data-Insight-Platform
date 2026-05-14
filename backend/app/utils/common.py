import pandas as pd
import logging
from sqlalchemy.orm import Session
from slowapi.util import get_remote_address
from slowapi import Limiter
from ..models.audit_log import AuditLog

logger = logging.getLogger(__name__)

limiter = Limiter(key_func=get_remote_address)


def log_action(db: Session, user_id: int, action: str, resource_type: str = None, resource_id: int = None, detail: str = None, ip: str = None):
    log = AuditLog(
        user_id=user_id, action=action, resource_type=resource_type,
        resource_id=resource_id, detail=detail, ip_address=ip,
    )
    db.add(log)
    logger.info(f"user_id={user_id} action={action} resource={resource_type}:{resource_id} detail={detail}")


def compute_basic_stats(df: pd.DataFrame) -> dict:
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
