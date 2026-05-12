import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional


class DataCleaningService:
    @staticmethod
    def get_missing_summary(df: pd.DataFrame) -> Dict[str, Any]:
        missing_info = {}
        for col in df.columns:
            null_count = int(df[col].isnull().sum())
            if null_count > 0:
                missing_info[col] = {
                    "count": null_count,
                    "percentage": round(null_count / len(df) * 100, 2),
                    "dtype": str(df[col].dtype),
                }
        return {
            "total_rows": len(df),
            "total_missing": int(df.isnull().sum().sum()),
            "columns_with_missing": len(missing_info),
            "details": missing_info,
        }

    @staticmethod
    def fill_missing(df: pd.DataFrame, strategy: str, columns: Optional[List[str]] = None, fill_value: Any = None) -> pd.DataFrame:
        df = df.copy()
        target_cols = columns or df.columns.tolist()
        for col in target_cols:
            if col not in df.columns:
                continue
            if strategy == "mean" and pd.api.types.is_numeric_dtype(df[col]):
                df[col] = df[col].fillna(df[col].mean())
            elif strategy == "median" and pd.api.types.is_numeric_dtype(df[col]):
                df[col] = df[col].fillna(df[col].median())
            elif strategy == "mode":
                mode_val = df[col].mode()
                if len(mode_val) > 0:
                    df[col] = df[col].fillna(mode_val.iloc[0])
            elif strategy == "ffill":
                df[col] = df[col].ffill()
            elif strategy == "bfill":
                df[col] = df[col].bfill()
            elif strategy == "drop":
                df = df.dropna(subset=[col])
            elif strategy == "value":
                df[col] = df[col].fillna(fill_value)
            elif strategy == "zero":
                df[col] = df[col].fillna(0)
        return df

    @staticmethod
    def remove_duplicates(df: pd.DataFrame, columns: Optional[List[str]] = None, keep: str = "first") -> pd.DataFrame:
        before = len(df)
        if columns:
            valid_cols = [c for c in columns if c in df.columns]
            df = df.drop_duplicates(subset=valid_cols, keep=keep)
        else:
            df = df.drop_duplicates(keep=keep)
        return df, before - len(df)

    @staticmethod
    def convert_types(df: pd.DataFrame, conversions: Dict[str, str]) -> pd.DataFrame:
        df = df.copy()
        for col, target_type in conversions.items():
            if col not in df.columns:
                continue
            try:
                if target_type == "int":
                    df[col] = pd.to_numeric(df[col], errors="coerce").astype("Int64")
                elif target_type == "float":
                    df[col] = pd.to_numeric(df[col], errors="coerce")
                elif target_type == "str":
                    df[col] = df[col].astype(str)
                elif target_type == "datetime":
                    df[col] = pd.to_datetime(df[col], errors="coerce")
                elif target_type == "category":
                    df[col] = df[col].astype("category")
            except Exception:
                pass
        return df

    @staticmethod
    def remove_outliers(df: pd.DataFrame, columns: Optional[List[str]] = None, method: str = "iqr", factor: float = 1.5) -> pd.DataFrame:
        df = df.copy()
        numeric_cols = columns or df.select_dtypes(include=[np.number]).columns.tolist()
        removed_total = 0
        for col in numeric_cols:
            if col not in df.columns or not pd.api.types.is_numeric_dtype(df[col]):
                continue
            if method == "iqr":
                q1 = df[col].quantile(0.25)
                q3 = df[col].quantile(0.75)
                iqr = q3 - q1
                lower = q1 - factor * iqr
                upper = q3 + factor * iqr
                mask = (df[col] >= lower) & (df[col] <= upper) | df[col].isna()
                removed_total += int((~mask).sum())
                df = df[mask]
            elif method == "zscore":
                mean = df[col].mean()
                std = df[col].std()
                if std > 0:
                    z_scores = np.abs((df[col] - mean) / std)
                    mask = z_scores <= factor
                    removed_total += int((~mask).sum())
                    df = df[mask | df[col].isna()]
        return df, removed_total

    @staticmethod
    def rename_columns(df: pd.DataFrame, mapping: Dict[str, str]) -> pd.DataFrame:
        valid_mapping = {k: v for k, v in mapping.items() if k in df.columns}
        return df.rename(columns=valid_mapping)

    @staticmethod
    def drop_columns(df: pd.DataFrame, columns: List[str]) -> pd.DataFrame:
        valid_cols = [c for c in columns if c in df.columns]
        return df.drop(columns=valid_cols)

    @staticmethod
    def filter_rows(df: pd.DataFrame, column: str, operator: str, value: Any) -> pd.DataFrame:
        if column not in df.columns:
            return df
        if operator == "eq":
            return df[df[column] == value]
        elif operator == "ne":
            return df[df[column] != value]
        elif operator == "gt":
            return df[df[column] > value]
        elif operator == "gte":
            return df[df[column] >= value]
        elif operator == "lt":
            return df[df[column] < value]
        elif operator == "lte":
            return df[df[column] <= value]
        elif operator == "contains":
            return df[df[column].astype(str).str.contains(str(value), na=False)]
        elif operator == "not_contains":
            return df[~df[column].astype(str).str.contains(str(value), na=False)]
        return df

    @staticmethod
    def save_cleaned_dataset(df: pd.DataFrame, file_path: str, file_type: str) -> tuple:
        if file_type == "csv":
            df.to_csv(file_path, index=False, encoding="utf-8-sig")
        else:
            df.to_excel(file_path, index=False)
        return len(df), len(df.columns)
