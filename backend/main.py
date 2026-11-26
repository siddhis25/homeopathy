"""
HomeoGuide sync server.

The web client is offline-first: every record lives in the browser (IndexedDB)
and changes are queued in an outbox. This service is the clinic's shared copy:

  POST /api/auth/login     -> bearer token for the doctor account
  POST /api/sync/push      -> apply queued client mutations (last-write-wins)
  GET  /api/sync/pull      -> changes since a cursor (monotonic server sequence)
  GET  /api/health         -> liveness probe used for the online indicator

Records are stored as JSON documents keyed by (collection, id), so the client's
domain model can evolve without database migrations.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, AsyncIterator, Iterator, Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

COLLECTIONS = {
    "patients",
    "consultations",
    "prescriptions",
    "followUps",
    "attachments",
    "remedies",
    "symptoms",
    "diseases",
    "knowledge",
    "activity",
    "notifications",
}

DB_PATH = Path(os.getenv("HOMEOGUIDE_DB", Path(__file__).resolve().parent / "homeoguide.db"))
TOKEN_TTL = timedelta(hours=int(os.getenv("HOMEOGUIDE_TOKEN_TTL_HOURS", "720")))
MAX_BATCH = 200
MAX_RECORD_BYTES = 1_500_000  # attachments may embed small files as data URLs

DOCTOR = {
    "name": os.getenv("DOCTOR_NAME", "Dr. Sushant Sutar"),
    "email": os.getenv("DOCTOR_EMAIL", "doctor@homeoguide.app"),
    "qualification": os.getenv("DOCTOR_QUALIFICATION", "M.D. (Hom.)"),
    "registrationNo": os.getenv("DOCTOR_REGISTRATION", "MCH-2014-0457"),
    "clinicName": os.getenv("CLINIC_NAME", "Siddhi Homeopathy Clinic"),
    "clinicAddress": os.getenv("CLINIC_ADDRESS", "Pune, Maharashtra"),
    "clinicPhone": os.getenv("CLINIC_PHONE", "+91 72493 66084"),
}
DOCTOR_PASSWORD = os.getenv("DOCTOR_PASSWORD", "")


# --------------------------------------------------------------------------- storage


def connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


@contextmanager
def db() -> Iterator[sqlite3.Connection]:
    conn = connect()
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS records (
                collection  TEXT    NOT NULL,
                id          TEXT    NOT NULL,
                data        TEXT    NOT NULL,
                updated_at  TEXT    NOT NULL,
                deleted     INTEGER NOT NULL DEFAULT 0,
                seq         INTEGER NOT NULL,
                PRIMARY KEY (collection, id)
            );
            CREATE INDEX IF NOT EXISTS records_seq ON records (seq);

            CREATE TABLE IF NOT EXISTS sessions (
                token_hash  TEXT PRIMARY KEY,
                email       TEXT NOT NULL,
                expires_at  TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS meta (
                key   TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            INSERT OR IGNORE INTO meta (key, value) VALUES ('seq', '0');
            """
        )


def next_seq(conn: sqlite3.Connection) -> int:
    conn.execute("UPDATE meta SET value = CAST(value AS INTEGER) + 1 WHERE key = 'seq'")
    return int(conn.execute("SELECT value FROM meta WHERE key = 'seq'").fetchone()["value"])


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def now() -> datetime:
    return datetime.now(timezone.utc)


# --------------------------------------------------------------------------- schemas


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=1, max_length=200)


class Mutation(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    collection: str
    op: Literal["upsert", "delete"]
    recordId: str = Field(min_length=1, max_length=100)
    record: dict[str, Any] | None = None
    at: str


class PushRequest(BaseModel):
    mutations: list[Mutation] = Field(max_length=MAX_BATCH)


# --------------------------------------------------------------------------- app

@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    init_db()
    yield


app = FastAPI(title="HomeoGuide API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:4173").split(",") if o.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


def require_session(authorization: str = Header(default="")) -> str:
    if not authorization.startswith("Bearer "):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sign in required.")
    token = authorization.removeprefix("Bearer ").strip()
    with db() as conn:
        row = conn.execute("SELECT email, expires_at FROM sessions WHERE token_hash = ?", (hash_token(token),)).fetchone()
    if not row or datetime.fromisoformat(row["expires_at"]) < now():
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session expired. Please sign in again.")
    return str(row["email"])


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "time": now().isoformat()}


@app.post("/api/auth/login")
def login(payload: LoginRequest) -> dict[str, Any]:
    if not DOCTOR_PASSWORD:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Server login is not configured. Set DOCTOR_PASSWORD.")
    email_ok = hmac.compare_digest(payload.email.strip().lower(), DOCTOR["email"].lower())
    password_ok = hmac.compare_digest(payload.password, DOCTOR_PASSWORD)
    if not (email_ok and password_ok):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password.")
    token = secrets.token_urlsafe(32)
    with db() as conn:
        conn.execute("DELETE FROM sessions WHERE expires_at < ?", (now().isoformat(),))
        conn.execute(
            "INSERT INTO sessions (token_hash, email, expires_at) VALUES (?, ?, ?)",
            (hash_token(token), DOCTOR["email"], (now() + TOKEN_TTL).isoformat()),
        )
    return {"token": token, "doctor": DOCTOR}


@app.post("/api/auth/logout")
def logout(authorization: str = Header(default="")) -> dict[str, bool]:
    token = authorization.removeprefix("Bearer ").strip()
    with db() as conn:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (hash_token(token),))
    return {"ok": True}


@app.post("/api/sync/push")
def push(payload: PushRequest, _: str = Depends(require_session)) -> dict[str, Any]:
    """
    Apply client mutations with last-write-wins on the record's updatedAt.
    Older writes are acknowledged but ignored, so the client can clear its outbox;
    the newer server version is delivered on the next pull.
    """
    accepted: list[str] = []
    applied = 0
    with db() as conn:
        for m in payload.mutations:
            if m.collection not in COLLECTIONS:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Unknown collection: {m.collection}")
            record = m.record or {"id": m.recordId, "updatedAt": m.at, "deleted": True}
            if record.get("id") != m.recordId:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, "Record id does not match mutation.")
            data = json.dumps(record, separators=(",", ":"))
            if len(data) > MAX_RECORD_BYTES:
                raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, f"Record {m.recordId} is too large.")
            updated_at = str(record.get("updatedAt") or m.at)
            deleted = 1 if m.op == "delete" or record.get("deleted") else 0

            existing = conn.execute(
                "SELECT updated_at FROM records WHERE collection = ? AND id = ?", (m.collection, m.recordId)
            ).fetchone()
            if existing is None or existing["updated_at"] <= updated_at:
                conn.execute(
                    """
                    INSERT INTO records (collection, id, data, updated_at, deleted, seq)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT (collection, id) DO UPDATE SET
                        data = excluded.data, updated_at = excluded.updated_at,
                        deleted = excluded.deleted, seq = excluded.seq
                    """,
                    (m.collection, m.recordId, data, updated_at, deleted, next_seq(conn)),
                )
                applied += 1
            accepted.append(m.id)
    return {"accepted": accepted, "applied": applied}


@app.get("/api/sync/pull")
def pull(since: int = Query(default=0, ge=0), limit: int = Query(default=5000, ge=1, le=20000), _: str = Depends(require_session)) -> dict[str, Any]:
    with db() as conn:
        rows = conn.execute(
            "SELECT collection, data, seq FROM records WHERE seq > ? ORDER BY seq LIMIT ?", (since, limit)
        ).fetchall()
    cursor = rows[-1]["seq"] if rows else since
    return {
        "changes": [{"collection": r["collection"], "record": json.loads(r["data"])} for r in rows],
        "cursor": str(cursor),
        "hasMore": len(rows) == limit,
    }
