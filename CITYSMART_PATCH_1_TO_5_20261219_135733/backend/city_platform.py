import os
import json
import time
import sqlite3
from pathlib import Path
from datetime import datetime, timezone
from typing import Any

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

load_dotenv()

router = APIRouter(prefix="/api/city", tags=["City Intelligence"])

ROOT = Path(__file__).resolve().parents[1]
DB_PATH = ROOT / "data" / "city_platform.db"

TOMTOM_KEY = os.getenv("TOMTOM_API_KEY", "")
GROQ_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

CITY_LAT = float(os.getenv("CITY_LAT", "28.6315"))
CITY_LON = float(os.getenv("CITY_LON", "77.2167"))

_cache = {}
CACHE_SECONDS = 45

def db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def initialize_db():
    with db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS city_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                kind TEXT NOT NULL,
                payload TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.commit()

initialize_db()

def utc_now():
    return datetime.now(timezone.utc).isoformat()

async def get_traffic():
    if not TOMTOM_KEY:
        return {
            "available": False,
            "source": "unavailable",
            "message": "TomTom API key is not configured"
        }

    cache_key = "traffic"
    cached = _cache.get(cache_key)
    if cached and time.time() - cached["time"] < CACHE_SECONDS:
        return cached["data"]

    url = (
        "https://api.tomtom.com/traffic/services/4/flowSegmentData/"
        "absolute/10/json"
    )

    params = {
        "key": TOMTOM_KEY,
        "point": f"{CITY_LAT},{CITY_LON}"
    }

    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            raw = response.json()

        segment = raw.get("flowSegmentData", {})
        current = segment.get("currentSpeed")
        free = segment.get("freeFlowSpeed")

        congestion = None
        if current is not None and free:
            congestion = round(max(0, (1 - current / free) * 100), 1)

        result = {
            "available": current is not None,
            "source": "TomTom Traffic Flow API",
            "current_speed_kmh": current,
            "free_flow_speed_kmh": free,
            "current_travel_time_seconds": segment.get("currentTravelTime"),
            "free_flow_travel_time_seconds": segment.get("freeFlowTravelTime"),
            "confidence": segment.get("confidence"),
            "road_closed": segment.get("roadClosure"),
            "congestion_percent": congestion,
            "fetched_at": utc_now()
        }

        _cache[cache_key] = {"time": time.time(), "data": result}
        return result

    except Exception as exc:
        return {
            "available": False,
            "source": "TomTom Traffic Flow API",
            "error": str(exc)
        }

async def get_weather():
    cache_key = "weather"
    cached = _cache.get(cache_key)

    if cached and time.time() - cached["time"] < CACHE_SECONDS:
        return cached["data"]

    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": CITY_LAT,
        "longitude": CITY_LON,
        "current": (
            "temperature_2m,relative_humidity_2m,"
            "apparent_temperature,is_day,precipitation,"
            "rain,showers,weather_code,wind_speed_10m"
        ),
        "timezone": "auto"
    }

    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            raw = response.json()

        result = {
            "available": True,
            "source": "Open-Meteo",
            "current": raw.get("current", {}),
            "timezone": raw.get("timezone"),
            "fetched_at": utc_now()
        }

        _cache[cache_key] = {"time": time.time(), "data": result}
        return result

    except Exception as exc:
        return {
            "available": False,
            "source": "Open-Meteo",
            "error": str(exc)
        }

@router.get("/health")
async def city_health():
    return {
        "status": "ok",
        "service": "CitySmart Intelligence",
        "tomtom_configured": bool(TOMTOM_KEY),
        "groq_configured": bool(GROQ_KEY),
        "database": "sqlite",
        "timestamp": utc_now()
    }

@router.get("/live")
async def city_live():
    traffic, weather = await get_traffic(), await get_weather()

    return {
        "city": os.getenv("CITY_NAME", "New Delhi"),
        "location": {
            "latitude": CITY_LAT,
            "longitude": CITY_LON
        },
        "traffic": traffic,
        "weather": weather,
        "data_sources": {
            "traffic": traffic.get("source"),
            "weather": weather.get("source")
        },
        "updated_at": utc_now()
    }

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[dict[str, str]] = Field(default_factory=list, max_length=20)
    city_context: dict[str, Any] = Field(default_factory=dict)

@router.post("/chat")
async def city_chat(body: ChatRequest):
    if not GROQ_KEY:
        raise HTTPException(503, "Groq API key is not configured")

    messages = [{
        "role": "system",
        "content": (
            "You are CitySmart AI, an urban digital twin assistant. "
            "Use only the supplied city context for current readings. "
            "Clearly distinguish measured live data from simulation, "
            "estimates and unavailable sensor data. Never invent live "
            "parking occupancy, AQI sensors, emergency dispatch, "
            "ambulance GPS or real-world actions. You cannot control "
            "real traffic lights or emergency services. "
            "Give practical, concise explanations."
        )
    }]

    for item in body.history[-20:]:
        role = item.get("role")
        content = item.get("content")
        if role in ("user", "assistant") and isinstance(content, str):
            messages.append({"role": role, "content": content[:4000]})

    context = json.dumps(body.city_context, ensure_ascii=False)[:12000]
    messages.append({
        "role": "user",
        "content": (
            "Current city context (source-labelled): " + context +
            "\n\nQuestion: " + body.message
        )
    })

    try:
        async with httpx.AsyncClient(timeout=35) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {GROQ_KEY}"},
                json={
                    "model": GROQ_MODEL,
                    "messages": messages,
                    "temperature": 0.3,
                    "max_tokens": 1000
                }
            )

        if response.status_code >= 400:
            raise HTTPException(
                response.status_code,
                "Groq request failed: " + response.text[:500]
            )

        data = response.json()
        return {
            "reply": data["choices"][0]["message"]["content"],
            "model": GROQ_MODEL,
            "source": "Groq",
            "timestamp": utc_now()
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, str(exc))

ALLOWED_KINDS = {
    "incident",
    "emergency_vehicle",
    "parking",
    "infrastructure",
    "environment",
    "scenario"
}

class RecordRequest(BaseModel):
    kind: str
    payload: dict[str, Any]

@router.get("/records")
async def list_records(kind: str | None = None, limit: int = 100):
    if kind and kind not in ALLOWED_KINDS:
        raise HTTPException(400, "Unsupported record kind")

    limit = max(1, min(limit, 250))

    with db() as conn:
        if kind:
            rows = conn.execute(
                "SELECT * FROM city_records WHERE kind=? "
                "ORDER BY id DESC LIMIT ?",
                (kind, limit)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM city_records "
                "ORDER BY id DESC LIMIT ?",
                (limit,)
            ).fetchall()

    return [{
        "id": row["id"],
        "kind": row["kind"],
        "payload": json.loads(row["payload"]),
        "created_at": row["created_at"]
    } for row in rows]

@router.post("/records")
async def create_record(body: RecordRequest, request: Request):
    if body.kind not in ALLOWED_KINDS:
        raise HTTPException(400, "Unsupported record kind")

    # Writes are protected when CITY_WRITE_TOKEN is configured.
    token = os.getenv("CITY_WRITE_TOKEN")
    if token and request.headers.get("x-city-token") != token:
        raise HTTPException(401, "Invalid city write token")

    serialized = json.dumps(body.payload, ensure_ascii=False)

    if len(serialized) > 20000:
        raise HTTPException(413, "Record is too large")

    with db() as conn:
        cursor = conn.execute(
            "INSERT INTO city_records(kind,payload,created_at) "
            "VALUES(?,?,?)",
            (body.kind, serialized, utc_now())
        )
        conn.commit()
        record_id = cursor.lastrowid

    return {
        "id": record_id,
        "kind": body.kind,
        "created_at": utc_now(),
        "saved": True
    }

@router.delete("/records/{record_id}")
async def delete_record(record_id: int, request: Request):
    token = os.getenv("CITY_WRITE_TOKEN")
    if token and request.headers.get("x-city-token") != token:
        raise HTTPException(401, "Invalid city write token")

    with db() as conn:
        cursor = conn.execute(
            "DELETE FROM city_records WHERE id=?",
            (record_id,)
        )
        conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(404, "Record not found")

    return {"deleted": True, "id": record_id}
