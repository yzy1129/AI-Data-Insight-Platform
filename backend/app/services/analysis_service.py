import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional


class AnalysisService:
    @staticmethod
    def load_dataset(file_path: str, file_type: str, nrows: Optional[int] = None) -> pd.DataFrame:
        if file_type == "csv":
            df = pd.read_csv(file_path, encoding="utf-8-sig", nrows=nrows)
        else:
            df = pd.read_excel(file_path, nrows=nrows)
        return df

    @staticmethod
    def descriptive_stats(df: pd.DataFrame) -> Dict[str, Any]:
        result = {"columns": {}}
        for col in df.columns:
            col_data = df[col].dropna()
            info = {
                "dtype": str(df[col].dtype),
                "count": int(len(col_data)),
                "null_count": int(df[col].isnull().sum()),
                "unique_count": int(col_data.nunique()),
            }
            if pd.api.types.is_numeric_dtype(col_data):
                info.update({
                    "mean": float(col_data.mean()),
                    "std": float(col_data.std()),
                    "min": float(col_data.min()),
                    "max": float(col_data.max()),
                    "median": float(col_data.median()),
                    "q25": float(col_data.quantile(0.25)),
                    "q75": float(col_data.quantile(0.75)),
                })
            else:
                top_values = col_data.value_counts().head(10).to_dict()
                info["top_values"] = {str(k): int(v) for k, v in top_values.items()}
            result["columns"][col] = info
        return result

    @staticmethod
    def generate_chart_data(
        df: pd.DataFrame,
        chart_type: str,
        x_column: Optional[str] = None,
        y_column: Optional[str] = None,
        group_column: Optional[str] = None,
    ) -> Dict[str, Any]:
        if chart_type == "line":
            return AnalysisService._line_chart(df, x_column, y_column, group_column)
        elif chart_type == "bar":
            return AnalysisService._bar_chart(df, x_column, y_column, group_column)
        elif chart_type == "pie":
            return AnalysisService._pie_chart(df, x_column)
        elif chart_type == "scatter":
            return AnalysisService._scatter_chart(df, x_column, y_column, group_column)
        elif chart_type == "heatmap":
            return AnalysisService._heatmap(df)
        elif chart_type == "boxplot":
            return AnalysisService._boxplot(df, y_column, group_column)
        elif chart_type == "histogram":
            return AnalysisService._histogram(df, x_column)
        else:
            raise ValueError(f"不支持的图表类型: {chart_type}")

    @staticmethod
    def auto_charts(df: pd.DataFrame) -> List[Dict[str, Any]]:
        charts = []
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        categorical_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()

        if len(numeric_cols) >= 2:
            charts.append({
                "type": "scatter",
                "title": f"{numeric_cols[0]} vs {numeric_cols[1]}",
                "data": AnalysisService._scatter_chart(df, numeric_cols[0], numeric_cols[1], None),
            })

        if categorical_cols and numeric_cols:
            charts.append({
                "type": "bar",
                "title": f"{numeric_cols[0]} by {categorical_cols[0]}",
                "data": AnalysisService._bar_chart(df, categorical_cols[0], numeric_cols[0], None),
            })
            charts.append({
                "type": "pie",
                "title": f"{categorical_cols[0]} Distribution",
                "data": AnalysisService._pie_chart(df, categorical_cols[0]),
            })

        if len(numeric_cols) >= 1:
            charts.append({
                "type": "histogram",
                "title": f"{numeric_cols[0]} Distribution",
                "data": AnalysisService._histogram(df, numeric_cols[0]),
            })
            if len(numeric_cols) >= 2:
                charts.append({
                    "type": "line",
                    "title": f"{numeric_cols[0]} & {numeric_cols[1]} Trend",
                    "data": AnalysisService._line_chart(df, None, numeric_cols[0], None),
                })
            charts.append({
                "type": "boxplot",
                "title": f"{numeric_cols[0]} Box Plot",
                "data": AnalysisService._boxplot(df, numeric_cols[0], None),
            })

        if len(numeric_cols) >= 3:
            charts.append({
                "type": "heatmap",
                "title": "Correlation Heatmap",
                "data": AnalysisService._heatmap(df),
            })

        return charts

    @staticmethod
    def _line_chart(df, x_col, y_col, group_col) -> Dict:
        if y_col is None:
            numeric_cols = df.select_dtypes(include=[np.number]).columns
            y_col = numeric_cols[0] if len(numeric_cols) > 0 else df.columns[0]
        data = df[y_col].dropna().tolist()
        labels = list(range(len(data)))
        if x_col and x_col in df.columns:
            labels = df[x_col].dropna().astype(str).tolist()[:len(data)]
        return {"labels": labels, "values": data, "xAxis": x_col or "index", "yAxis": y_col}

    @staticmethod
    def _bar_chart(df, x_col, y_col, group_col) -> Dict:
        if x_col and y_col:
            grouped = df.groupby(x_col)[y_col].mean().sort_values(ascending=False).head(20)
            return {"labels": [str(k) for k in grouped.index], "values": [float(v) for v in grouped.values]}
        elif x_col:
            counts = df[x_col].value_counts().head(20)
            return {"labels": [str(k) for k in counts.index], "values": [int(v) for v in counts.values]}
        return {"labels": [], "values": []}

    @staticmethod
    def _pie_chart(df, col) -> Dict:
        if col is None:
            return {"labels": [], "values": []}
        counts = df[col].value_counts().head(10)
        return {"labels": [str(k) for k in counts.index], "values": [int(v) for v in counts.values]}

    @staticmethod
    def _scatter_chart(df, x_col, y_col, group_col) -> Dict:
        if x_col is None or y_col is None:
            return {"data": []}
        valid = df[[x_col, y_col]].dropna()
        data = [[float(valid[x_col].iloc[i]), float(valid[y_col].iloc[i])] for i in range(min(len(valid), 1000))]
        return {"data": data, "xAxis": x_col, "yAxis": y_col}

    @staticmethod
    def _heatmap(df) -> Dict:
        numeric = df.select_dtypes(include=[np.number])
        if numeric.empty or numeric.shape[1] < 2:
            return {"labels": [], "matrix": []}
        corr = numeric.corr()
        labels = corr.columns.tolist()
        matrix = corr.values.tolist()
        return {"labels": labels, "matrix": [[round(float(v), 4) for v in row] for row in matrix]}

    @staticmethod
    def _boxplot(df, y_col, group_col) -> Dict:
        if y_col is None:
            return {"categories": [], "data": []}
        col_data = df[y_col].dropna()
        if group_col and group_col in df.columns:
            groups = df.groupby(group_col)[y_col].apply(lambda x: x.dropna().tolist()).to_dict()
            categories = list(groups.keys())[:20]
            data = [groups[k] for k in categories]
            return {"categories": [str(c) for c in categories], "data": data}
        q1 = float(col_data.quantile(0.25))
        q2 = float(col_data.median())
        q3 = float(col_data.quantile(0.75))
        iqr = q3 - q1
        return {
            "categories": [y_col],
            "data": [[q1, q2, q3, max(float(col_data.min()), q1 - 1.5 * iqr), min(float(col_data.max()), q3 + 1.5 * iqr)]],
        }

    @staticmethod
    def _histogram(df, col) -> Dict:
        if col is None:
            return {"labels": [], "values": []}
        col_data = df[col].dropna()
        if not pd.api.types.is_numeric_dtype(col_data):
            counts = col_data.value_counts().head(20)
            return {"labels": [str(k) for k in counts.index], "values": [int(v) for v in counts.values]}
        hist, edges = np.histogram(col_data, bins=20)
        labels = [f"{edges[i]:.2f}-{edges[i+1]:.2f}" for i in range(len(hist))]
        return {"labels": labels, "values": hist.tolist()}

    @staticmethod
    def correlation_matrix(df: pd.DataFrame, method: str = "pearson", columns: Optional[List[str]] = None) -> Dict[str, Any]:
        numeric_df = df.select_dtypes(include=[np.number])
        if columns:
            valid_cols = [c for c in columns if c in numeric_df.columns]
            if valid_cols:
                numeric_df = numeric_df[valid_cols]
        if numeric_df.shape[1] < 2:
            return {"error": "至少需要2个数值列才能计算相关性", "columns": [], "matrix": []}
        corr = numeric_df.corr(method=method)
        labels = corr.columns.tolist()
        matrix = corr.values.tolist()
        pairs = []
        for i in range(len(labels)):
            for j in range(i + 1, len(labels)):
                val = float(corr.iloc[i, j])
                pairs.append({"col1": labels[i], "col2": labels[j], "correlation": round(val, 4)})
        pairs.sort(key=lambda x: abs(x["correlation"]), reverse=True)
        return {
            "columns": labels,
            "matrix": [[round(float(v), 4) for v in row] for row in matrix],
            "method": method,
            "top_pairs": pairs[:20],
        }

    @staticmethod
    def data_quality_score(df: pd.DataFrame) -> Dict[str, Any]:
        total_cells = df.shape[0] * df.shape[1]
        if total_cells == 0:
            return {"score": 0, "completeness": 0, "uniqueness": 0, "consistency": 0, "details": {}}

        missing_cells = int(df.isnull().sum().sum())
        completeness = round((1 - missing_cells / total_cells) * 100, 1)

        duplicate_rows = int(df.duplicated().sum())
        uniqueness = round((1 - duplicate_rows / df.shape[0]) * 100, 1) if df.shape[0] > 0 else 100

        numeric_cols = df.select_dtypes(include=[np.number]).columns
        outlier_total = 0
        numeric_count = len(numeric_cols)
        outlier_details = {}
        for col in numeric_cols:
            col_data = df[col].dropna()
            if len(col_data) < 10:
                continue
            q1 = col_data.quantile(0.25)
            q3 = col_data.quantile(0.75)
            iqr = q3 - q1
            outliers = int(((col_data < q1 - 1.5 * iqr) | (col_data > q3 + 1.5 * iqr)).sum())
            outlier_total += outliers
            if outliers > 0:
                outlier_details[col] = {"count": outliers, "percentage": round(outliers / len(col_data) * 100, 2)}
        max_outlier_cells = numeric_count * df.shape[0] if numeric_count > 0 else 1
        consistency = round((1 - outlier_total / max_outlier_cells) * 100, 1)

        score = round(completeness * 0.4 + uniqueness * 0.3 + consistency * 0.3, 1)

        missing_details = {}
        for col in df.columns:
            mc = int(df[col].isnull().sum())
            if mc > 0:
                missing_details[col] = {"count": mc, "percentage": round(mc / df.shape[0] * 100, 2)}

        return {
            "score": score,
            "completeness": completeness,
            "uniqueness": uniqueness,
            "consistency": consistency,
            "total_rows": df.shape[0],
            "total_columns": df.shape[1],
            "missing_cells": missing_cells,
            "duplicate_rows": duplicate_rows,
            "outlier_cells": outlier_total,
            "missing_details": missing_details,
            "outlier_details": outlier_details,
        }

    @staticmethod
    def detect_anomalies(df: pd.DataFrame) -> List[Dict[str, Any]]:
        anomalies = []
        numeric_cols = df.select_dtypes(include=[np.number]).columns
        for col in numeric_cols:
            col_data = df[col].dropna()
            if len(col_data) < 10:
                continue
            q1 = col_data.quantile(0.25)
            q3 = col_data.quantile(0.75)
            iqr = q3 - q1
            lower = q1 - 1.5 * iqr
            upper = q3 + 1.5 * iqr
            outlier_count = int(((col_data < lower) | (col_data > upper)).sum())
            if outlier_count > 0:
                anomalies.append({
                    "column": col,
                    "outlier_count": outlier_count,
                    "lower_bound": float(lower),
                    "upper_bound": float(upper),
                    "percentage": round(outlier_count / len(col_data) * 100, 2),
                })
        return anomalies
