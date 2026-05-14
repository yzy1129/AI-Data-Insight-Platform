import pytest
import io
import csv
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _get_token():
    import uuid
    username = f"datauser_{uuid.uuid4().hex[:8]}"
    email = f"{username}@test.com"
    reg = client.post("/api/auth/register", json={
        "username": username,
        "email": email,
        "password": "testpassword123",
    })
    return reg.json()["access_token"]


def _create_csv_file():
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["name", "age", "salary"])
    writer.writerow(["Alice", 30, 50000])
    writer.writerow(["Bob", 25, 60000])
    writer.writerow(["Charlie", 35, 70000])
    output.seek(0)
    return io.BytesIO(output.getvalue().encode("utf-8"))


def test_upload_csv():
    token = _get_token()
    files = {"file": ("test.csv", _create_csv_file(), "text/csv")}
    response = client.post(
        "/api/data/upload",
        files=files,
        data={"name": "Test Dataset"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Test Dataset"
    assert data["row_count"] == 3
    assert data["column_count"] == 3


def test_list_datasets():
    token = _get_token()
    files = {"file": ("test.csv", _create_csv_file(), "text/csv")}
    client.post("/api/data/upload", files=files, data={"name": "DS1"}, headers={"Authorization": f"Bearer {token}"})
    response = client.get("/api/data/datasets", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "datasets" in data
    assert data["total"] >= 1


def test_delete_dataset():
    token = _get_token()
    files = {"file": ("test.csv", _create_csv_file(), "text/csv")}
    upload = client.post("/api/data/upload", files=files, data={"name": "ToDelete"}, headers={"Authorization": f"Bearer {token}"})
    ds_id = upload.json()["id"]
    response = client.delete(f"/api/data/datasets/{ds_id}", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200


def test_preview_dataset():
    token = _get_token()
    files = {"file": ("test.csv", _create_csv_file(), "text/csv")}
    upload = client.post("/api/data/upload", files=files, data={"name": "Preview"}, headers={"Authorization": f"Bearer {token}"})
    ds_id = upload.json()["id"]
    response = client.get(f"/api/data/datasets/{ds_id}/preview", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "columns" in data
    assert "data" in data


def test_upload_invalid_file():
    token = _get_token()
    files = {"file": ("test.txt", io.BytesIO(b"hello"), "text/plain")}
    response = client.post(
        "/api/data/upload",
        files=files,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 400
