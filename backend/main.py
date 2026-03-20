import os
import secrets
import sqlite3
from datetime import date, timedelta
from pathlib import Path
from typing import Dict, List
from urllib.parse import quote

from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "clinic.db"
DEFAULT_SLOTS = [
    "10:00 AM",
    "10:30 AM",
    "11:00 AM",
    "11:30 AM",
    "5:00 PM",
    "5:30 PM",
    "6:00 PM",
]
MORNING_SLOTS = ["10:00 AM", "10:30 AM", "11:00 AM", "5:00 PM", "5:30 PM"]
ADMIN_USERNAME = os.getenv("DOCTOR_USERNAME", "doctor")
ADMIN_PASSWORD = os.getenv("DOCTOR_PASSWORD", "doctor123")
active_tokens: set[str] = set()


class Appointment(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=8, max_length=20)
    date: str
    time: str = Field(min_length=3, max_length=20)
    problem: str = Field(min_length=5, max_length=500)


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    token: str
    role: str


class AvailabilityUpdate(BaseModel):
    date: str
    slots: List[str]


class AppointmentUpdate(BaseModel):
    date: str
    time: str = Field(min_length=3, max_length=20)


class AppointmentStatusUpdate(BaseModel):
    status: str


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def today_iso() -> str:
    return date.today().isoformat()


def tomorrow_iso() -> str:
    return (date.today() + timedelta(days=1)).isoformat()


def build_default_availability() -> Dict[str, List[str]]:
    return {
        today_iso(): MORNING_SLOTS.copy(),
        tomorrow_iso(): DEFAULT_SLOTS.copy(),
    }


def init_db() -> None:
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS appointments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                date TEXT NOT NULL,
                time TEXT NOT NULL,
                problem TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'booked',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(date, time)
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS availability (
                appointment_date TEXT PRIMARY KEY,
                slots_json TEXT NOT NULL
            )
            """
        )
        columns = [row["name"] for row in connection.execute("PRAGMA table_info(appointments)").fetchall()]
        if "status" not in columns:
            connection.execute("ALTER TABLE appointments ADD COLUMN status TEXT NOT NULL DEFAULT 'booked'")
        connection.commit()


def validate_status(value: str) -> str:
    allowed_statuses = {"booked", "confirmed", "completed", "cancelled"}
    if value not in allowed_statuses:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid appointment status.")
    return value


def serialize_slots(slots: List[str]) -> str:
    return "|".join(slots)


def deserialize_slots(raw_slots: str) -> List[str]:
    if not raw_slots:
        return []
    return [slot for slot in raw_slots.split("|") if slot]


def replace_availability_for_date(appointment_date: str, slots: List[str]) -> None:
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO availability (appointment_date, slots_json)
            VALUES (?, ?)
            ON CONFLICT(appointment_date)
            DO UPDATE SET slots_json = excluded.slots_json
            """,
            (appointment_date, serialize_slots(slots)),
        )
        connection.commit()


def reset_past_availability() -> Dict[str, List[str]]:
    defaults = build_default_availability()
    valid_dates = set(defaults.keys())

    with get_connection() as connection:
        existing_rows = connection.execute(
            "SELECT appointment_date, slots_json FROM availability"
        ).fetchall()
        existing_dates = {row["appointment_date"] for row in existing_rows}

        for appointment_date, default_slots in defaults.items():
            if appointment_date not in existing_dates:
                connection.execute(
                    "INSERT INTO availability (appointment_date, slots_json) VALUES (?, ?)",
                    (appointment_date, serialize_slots(default_slots)),
                )

        connection.execute(
            "DELETE FROM availability WHERE appointment_date NOT IN (?, ?)",
            (today_iso(), tomorrow_iso()),
        )
        connection.commit()

        rows = connection.execute(
            "SELECT appointment_date, slots_json FROM availability WHERE appointment_date IN (?, ?)",
            (today_iso(), tomorrow_iso()),
        ).fetchall()

    availability = {
        row["appointment_date"]: deserialize_slots(row["slots_json"])
        for row in rows
        if row["appointment_date"] in valid_dates
    }

    for appointment_date, default_slots in defaults.items():
        availability.setdefault(appointment_date, default_slots)

    return availability


def validate_patient_date(selected_date: str) -> None:
    if selected_date not in {today_iso(), tomorrow_iso()}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointments can only be booked for today or tomorrow.",
        )


def fetch_appointments() -> List[dict]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT id, name, phone, date, time, problem
                 , status
            FROM appointments
            WHERE date IN (?, ?)
            ORDER BY date, time
            """,
            (today_iso(), tomorrow_iso()),
        ).fetchall()

    return [
        {
            "id": row["id"],
            "name": row["name"],
            "phone": row["phone"],
            "date": row["date"],
            "time": row["time"],
            "problem": row["problem"],
            "status": row["status"],
        }
        for row in rows
    ]


def get_booked_slots(selected_date: str) -> List[str]:
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT time FROM appointments WHERE date = ?",
            (selected_date,),
        ).fetchall()

    return [row["time"] for row in rows]


def get_booked_slots_excluding(selected_date: str, appointment_id: int) -> List[str]:
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT time FROM appointments WHERE date = ? AND id != ?",
            (selected_date, appointment_id),
        ).fetchall()

    return [row["time"] for row in rows]


def require_admin_token(authorization: str = Header(default="")) -> str:
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Admin login required.")

    token = authorization.replace("Bearer ", "", 1).strip()
    if token not in active_tokens:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired admin session.")

    return token


@app.on_event("startup")
def startup() -> None:
    init_db()
    reset_past_availability()


@app.get("/")
def home():
    return {"message": "Siddhi Homeopathy API running"}


@app.post("/admin/login", response_model=TokenResponse)
def admin_login(payload: LoginRequest):
    if payload.username != ADMIN_USERNAME or payload.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password.")

    token = secrets.token_urlsafe(24)
    active_tokens.add(token)
    return {"token": token, "role": "doctor"}


@app.get("/availability")
def get_public_availability():
    return reset_past_availability()


@app.post("/appointment")
def book_appointment(data: Appointment):
    availability = reset_past_availability()
    validate_patient_date(data.date)

    available_slots = availability.get(data.date, [])
    if data.time not in available_slots:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This time slot is not available.")

    if data.time in get_booked_slots(data.date):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This slot has already been booked.")

    appointment_record = data.model_dump()

    try:
        with get_connection() as connection:
            connection.execute(
                """
                INSERT INTO appointments (name, phone, date, time, problem, status)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    appointment_record["name"],
                    appointment_record["phone"],
                    appointment_record["date"],
                    appointment_record["time"],
                    appointment_record["problem"],
                    "booked",
                ),
            )
            connection.commit()
    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This slot has already been booked.",
        ) from None

    return {
        "message": "Appointment booked successfully",
        "data": appointment_record,
    }


@app.get("/appointments/summary")
def get_public_appointment_summary():
    summary: Dict[str, List[str]] = {
        today_iso(): [],
        tomorrow_iso(): [],
    }

    for item in fetch_appointments():
        if item["date"] in summary:
            summary[item["date"]].append(item["time"])

    return summary


@app.get("/admin/appointments")
def get_admin_appointments(_: str = Depends(require_admin_token)):
    return fetch_appointments()


@app.put("/admin/appointments/{appointment_id}")
def update_admin_appointment(
    appointment_id: int,
    payload: AppointmentUpdate,
    _: str = Depends(require_admin_token),
):
    availability = reset_past_availability()
    validate_patient_date(payload.date)

    available_slots = availability.get(payload.date, [])
    if payload.time not in available_slots:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This time slot is not available.")

    if payload.time in get_booked_slots_excluding(payload.date, appointment_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This slot has already been booked.")

    with get_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE appointments
            SET date = ?, time = ?
            WHERE id = ?
            """,
            (payload.date, payload.time, appointment_id),
        )
        connection.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")

    return {
        "message": "Appointment updated successfully.",
        "appointments": fetch_appointments(),
    }


@app.patch("/admin/appointments/{appointment_id}/status")
def update_admin_appointment_status(
    appointment_id: int,
    payload: AppointmentStatusUpdate,
    _: str = Depends(require_admin_token),
):
    next_status = validate_status(payload.status)

    with get_connection() as connection:
        cursor = connection.execute(
            "UPDATE appointments SET status = ? WHERE id = ?",
            (next_status, appointment_id),
        )
        connection.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")

    return {
        "message": "Appointment status updated successfully.",
        "appointments": fetch_appointments(),
    }


@app.delete("/admin/appointments/{appointment_id}")
def delete_admin_appointment(appointment_id: int, _: str = Depends(require_admin_token)):
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM appointments WHERE id = ?",
            (appointment_id,),
        )
        connection.commit()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")

    return {
        "message": "Appointment cancelled successfully.",
        "appointments": fetch_appointments(),
    }


@app.get("/admin/availability")
def get_admin_availability(_: str = Depends(require_admin_token)):
    return reset_past_availability()


@app.put("/admin/availability")
def update_admin_availability(payload: AvailabilityUpdate, _: str = Depends(require_admin_token)):
    reset_past_availability()
    validate_patient_date(payload.date)

    cleaned_slots = [slot for slot in DEFAULT_SLOTS if slot in payload.slots]
    replace_availability_for_date(payload.date, cleaned_slots)

    return {
        "message": "Availability updated successfully.",
        "availability": reset_past_availability(),
    }


@app.get("/admin/reminder-link")
def get_reminder_link(phone: str, name: str, appointment_date: str, time: str, _: str = Depends(require_admin_token)):
    clean_phone = "".join(ch for ch in phone if ch.isdigit())
    if not clean_phone:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A valid phone number is required.")

    message = (
        f"Hello {name}, this is a reminder from Siddhi Homeopathy for your appointment on "
        f"{appointment_date} at {time}. Please reply if you need any changes."
    )
    return {"url": f"https://wa.me/{clean_phone}?text={quote(message)}"}
