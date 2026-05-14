import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_register_success():
    import uuid
    username = f"testuser_{uuid.uuid4().hex[:8]}"
    email = f"{username}@test.com"
    response = client.post("/api/auth/register", json={
        "username": username,
        "email": email,
        "password": "testpassword123",
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["username"] == username


def test_register_duplicate():
    import uuid
    username = f"dupuser_{uuid.uuid4().hex[:8]}"
    email = f"{username}@test.com"
    client.post("/api/auth/register", json={
        "username": username,
        "email": email,
        "password": "testpassword123",
    })
    response = client.post("/api/auth/register", json={
        "username": username,
        "email": f"other_{uuid.uuid4().hex[:8]}@test.com",
        "password": "testpassword123",
    })
    assert response.status_code == 400


def test_login_success():
    import uuid
    username = f"loginuser_{uuid.uuid4().hex[:8]}"
    email = f"{username}@test.com"
    password = "testpassword123"
    client.post("/api/auth/register", json={
        "username": username,
        "email": email,
        "password": password,
    })
    response = client.post("/api/auth/login", json={
        "username": username,
        "password": password,
    })
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_login_wrong_password():
    response = client.post("/api/auth/login", json={
        "username": "nonexistent",
        "password": "wrongpassword",
    })
    assert response.status_code == 401


def test_protected_route_no_token():
    response = client.get("/api/auth/me")
    assert response.status_code == 403


def test_protected_route_with_token():
    import uuid
    username = f"protuser_{uuid.uuid4().hex[:8]}"
    email = f"{username}@test.com"
    password = "testpassword123"
    reg = client.post("/api/auth/register", json={
        "username": username,
        "email": email,
        "password": password,
    })
    token = reg.json()["access_token"]
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["username"] == username
