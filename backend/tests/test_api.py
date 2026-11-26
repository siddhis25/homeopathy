import importlib

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("HOMEOGUIDE_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("DOCTOR_PASSWORD", "s3cret")
    import main

    importlib.reload(main)
    with TestClient(main.app) as c:
        yield c


def login(client):
    res = client.post("/api/auth/login", json={"email": "doctor@homeoguide.app", "password": "s3cret"})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['token']}"}


def mutation(mid, rid, updated, **extra):
    return {"id": mid, "collection": "patients", "op": "upsert", "recordId": rid, "at": updated, "record": {"id": rid, "updatedAt": updated, **extra}}


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_login_rejects_bad_password(client):
    assert client.post("/api/auth/login", json={"email": "doctor@homeoguide.app", "password": "nope"}).status_code == 401


def test_sync_requires_auth(client):
    assert client.get("/api/sync/pull").status_code == 401


def test_push_then_pull_roundtrip(client):
    h = login(client)
    res = client.post("/api/sync/push", headers=h, json={"mutations": [mutation("m1", "p1", "2026-01-01T00:00:00Z", name="A")]})
    assert res.json() == {"accepted": ["m1"], "applied": 1}
    pulled = client.get("/api/sync/pull", headers=h).json()
    assert pulled["changes"][0]["record"]["name"] == "A"
    # Nothing new after the cursor
    assert client.get(f"/api/sync/pull?since={pulled['cursor']}", headers=h).json()["changes"] == []


def test_last_write_wins(client):
    h = login(client)
    client.post("/api/sync/push", headers=h, json={"mutations": [mutation("m1", "p1", "2026-01-02T00:00:00Z", name="new")]})
    res = client.post("/api/sync/push", headers=h, json={"mutations": [mutation("m2", "p1", "2026-01-01T00:00:00Z", name="old")]})
    assert res.json() == {"accepted": ["m2"], "applied": 0}
    record = client.get("/api/sync/pull", headers=h).json()["changes"][0]["record"]
    assert record["name"] == "new"


def test_unknown_collection_rejected(client):
    h = login(client)
    bad = mutation("m1", "x", "2026-01-01T00:00:00Z")
    bad["collection"] = "secrets"
    assert client.post("/api/sync/push", headers=h, json={"mutations": [bad]}).status_code == 400
