import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional
from sklearn.cluster import KMeans, DBSCAN
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.decomposition import PCA
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    mean_squared_error, r2_score, accuracy_score,
    classification_report, silhouette_score,
)


class MLService:
    @staticmethod
    def kmeans_clustering(df: pd.DataFrame, features: List[str], n_clusters: int = 3) -> Dict[str, Any]:
        data = df[features].dropna()
        if len(data) < n_clusters:
            return {"error": "数据量不足以进行聚类分析"}

        scaler = StandardScaler()
        scaled = scaler.fit_transform(data)

        model = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        labels = model.fit_predict(scaled)

        sil_score = float(silhouette_score(scaled, labels)) if n_clusters > 1 else 0.0

        cluster_centers = scaler.inverse_transform(model.cluster_centers_)
        center_dicts = []
        for i, center in enumerate(cluster_centers):
            center_dicts.append({
                "cluster": i,
                "features": {features[j]: round(float(center[j]), 4) for j in range(len(features))},
            })

        cluster_sizes = {}
        for label in labels:
            cluster_sizes[int(label)] = cluster_sizes.get(int(label), 0) + 1

        sample_data = []
        for i in range(min(len(data), 500)):
            point = {feat: float(data.iloc[i][feat]) for feat in features}
            point["cluster"] = int(labels[i])
            sample_data.append(point)

        return {
            "n_clusters": n_clusters,
            "silhouette_score": round(sil_score, 4),
            "cluster_sizes": cluster_sizes,
            "centers": center_dicts,
            "data": sample_data,
            "inertia": round(float(model.inertia_), 4),
        }

    @staticmethod
    def dbscan_clustering(df: pd.DataFrame, features: List[str], eps: float = 0.5, min_samples: int = 5) -> Dict[str, Any]:
        data = df[features].dropna()
        if len(data) < min_samples:
            return {"error": "数据量不足以进行聚类分析"}

        scaler = StandardScaler()
        scaled = scaler.fit_transform(data)

        model = DBSCAN(eps=eps, min_samples=min_samples)
        labels = model.fit_predict(scaled)

        n_clusters = len(set(labels)) - (1 if -1 in labels else 0)
        noise_count = int((labels == -1).sum())

        cluster_sizes = {}
        for label in labels:
            cluster_sizes[int(label)] = cluster_sizes.get(int(label), 0) + 1

        sil_score = 0.0
        if n_clusters > 1 and len(set(labels)) > 1:
            mask = labels != -1
            if mask.sum() > 1:
                sil_score = float(silhouette_score(scaled[mask], labels[mask]))

        sample_data = []
        for i in range(min(len(data), 500)):
            point = {feat: float(data.iloc[i][feat]) for feat in features}
            point["cluster"] = int(labels[i])
            sample_data.append(point)

        return {
            "n_clusters": n_clusters,
            "noise_count": noise_count,
            "silhouette_score": round(sil_score, 4),
            "cluster_sizes": cluster_sizes,
            "data": sample_data,
        }

    @staticmethod
    def linear_regression(df: pd.DataFrame, feature_cols: List[str], target_col: str) -> Dict[str, Any]:
        data = df[feature_cols + [target_col]].dropna()
        if len(data) < 10:
            return {"error": "数据量不足以进行回归分析"}

        X = data[feature_cols].values
        y = data[target_col].values

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        model = LinearRegression()
        model.fit(X_train, y_train)

        y_pred = model.predict(X_test)
        r2 = float(r2_score(y_test, y_pred))
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))

        coefficients = {feature_cols[i]: round(float(model.coef_[i]), 6) for i in range(len(feature_cols))}

        actual_vs_predicted = []
        for i in range(min(len(y_test), 200)):
            actual_vs_predicted.append({
                "actual": float(y_test[i]),
                "predicted": float(y_pred[i]),
            })

        return {
            "model_type": "LinearRegression",
            "r2_score": round(r2, 4),
            "rmse": round(rmse, 4),
            "intercept": round(float(model.intercept_), 6),
            "coefficients": coefficients,
            "feature_importance": {k: abs(v) for k, v in coefficients.items()},
            "actual_vs_predicted": actual_vs_predicted,
            "train_size": len(X_train),
            "test_size": len(X_test),
        }

    @staticmethod
    def random_forest_regression(df: pd.DataFrame, feature_cols: List[str], target_col: str) -> Dict[str, Any]:
        data = df[feature_cols + [target_col]].dropna()
        if len(data) < 10:
            return {"error": "数据量不足以进行回归分析"}

        X = data[feature_cols].values
        y = data[target_col].values

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        model = RandomForestRegressor(n_estimators=100, random_state=42)
        model.fit(X_train, y_train)

        y_pred = model.predict(X_test)
        r2 = float(r2_score(y_test, y_pred))
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))

        importance = {feature_cols[i]: round(float(model.feature_importances_[i]), 4) for i in range(len(feature_cols))}

        actual_vs_predicted = []
        for i in range(min(len(y_test), 200)):
            actual_vs_predicted.append({
                "actual": float(y_test[i]),
                "predicted": float(y_pred[i]),
            })

        return {
            "model_type": "RandomForestRegressor",
            "r2_score": round(r2, 4),
            "rmse": round(rmse, 4),
            "feature_importance": importance,
            "actual_vs_predicted": actual_vs_predicted,
            "train_size": len(X_train),
            "test_size": len(X_test),
        }

    @staticmethod
    def classification(df: pd.DataFrame, feature_cols: List[str], target_col: str) -> Dict[str, Any]:
        data = df[feature_cols + [target_col]].dropna()
        if len(data) < 10:
            return {"error": "数据量不足以进行分类分析"}

        le = LabelEncoder()
        y = le.fit_transform(data[target_col].values)
        X = data[feature_cols].values

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        model = RandomForestClassifier(n_estimators=100, random_state=42)
        model.fit(X_train, y_train)

        y_pred = model.predict(X_test)
        accuracy = float(accuracy_score(y_test, y_pred))

        importance = {feature_cols[i]: round(float(model.feature_importances_[i]), 4) for i in range(len(feature_cols))}

        class_names = le.classes_.tolist()
        all_labels = list(range(len(class_names)))
        report = classification_report(y_test, y_pred, labels=all_labels, target_names=[str(c) for c in class_names], output_dict=True, zero_division=0)

        return {
            "model_type": "RandomForestClassifier",
            "accuracy": round(accuracy, 4),
            "classes": [str(c) for c in class_names],
            "feature_importance": importance,
            "classification_report": {
                str(k): {kk: round(float(vv), 4) if isinstance(vv, (int, float)) else vv for kk, vv in v.items()}
                for k, v in report.items()
                if isinstance(v, dict)
            },
            "train_size": len(X_train),
            "test_size": len(X_test),
        }

    @staticmethod
    def pca_analysis(df: pd.DataFrame, features: List[str], n_components: int = 2) -> Dict[str, Any]:
        data = df[features].dropna()
        if len(data) < n_components + 1:
            return {"error": "数据量不足以进行PCA分析"}

        scaler = StandardScaler()
        scaled = scaler.fit_transform(data)

        pca = PCA(n_components=min(n_components, len(features)))
        transformed = pca.fit_transform(scaled)

        explained_variance = pca.explained_variance_ratio_.tolist()
        cumulative = np.cumsum(explained_variance).tolist()

        loadings = []
        for i, comp in enumerate(pca.components_):
            loading = {features[j]: round(float(comp[j]), 4) for j in range(len(features))}
            loadings.append({"component": i, "loadings": loading})

        sample_data = []
        for i in range(min(len(transformed), 500)):
            point = {f"PC{j+1}": float(transformed[i][j]) for j in range(len(transformed[i]))}
            sample_data.append(point)

        return {
            "n_components": len(explained_variance),
            "explained_variance": [round(v, 4) for v in explained_variance],
            "cumulative_variance": [round(v, 4) for v in cumulative],
            "loadings": loadings,
            "data": sample_data,
        }

    @staticmethod
    def get_numeric_columns(df: pd.DataFrame) -> List[str]:
        return df.select_dtypes(include=[np.number]).columns.tolist()

    @staticmethod
    def get_categorical_columns(df: pd.DataFrame) -> List[str]:
        return df.select_dtypes(include=["object", "category"]).columns.tolist()
