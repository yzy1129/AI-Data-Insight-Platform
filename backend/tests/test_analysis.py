import pytest
import io
import csv
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _setup():
    import uuid
    username = f"analysisuser_{uuid.uuid4().hex[:8]}"
    reg = client.post("/api/auth/register", json={
        "username": username,
        "email": f"{username}@test.com",
        "password": "testpassword123",
    })
    token = reg.json()["access_token"]

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["name", "age", "salary", "dept"])
    for i in range(20):
        writer.writerow([f"user_{i}", 20 + i % 30, 30000 + i * 2000, ["eng", "sales", "hr"][i % 3]])
    output.seek(0)

    files = {"file": ("analysis_test.csv", io.BytesIO(output.getvalue().encode("utf-8")), "text/csv")}
    upload = client.post("/api/data/upload", files=files, data={"name": "Analysis DS"}, headers={"Authorization": f"Bearer {token}"})
    ds_id = upload.json()["id"]
    return token, ds_id


def test_get_stats():
    token, ds_id = _setup()
    response = client.get(f"/api/analysis/datasets/{ds_id}/stats", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "stats" in data
    assert "anomalies" in data


def test_get_columns():
    token, ds_id = _setup()
    response = client.get(f"/api/analysis/datasets/{ds_id}/columns", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "all" in data
    assert "numeric" in data
    assert "categorical" in data


def test_get_auto_charts():
    token, ds_id = _setup()
    response = client.get(f"/api/analysis/datasets/{ds_id}/auto-charts", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "charts" in data


def test_chart_data():
    token, ds_id = _setup()
    response = client.post("/api/analysis/chart", json={
        "dataset_id": ds_id,
        "chart_type": "bar",
        "x_column": "name",
        "y_column": "salary",
    }, headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "data" in data


def test_data_quality():
    token, ds_id = _setup()
    response = client.get(f"/api/analysis/datasets/{ds_id}/quality", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "score" in data
