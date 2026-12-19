import os
import json
import sqlite3
import time
from pathlib import Path
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()
DB_PATH = Path(__file__).resolve().parent / "citysmart_operations.db"

def connect():
    db = sqlite3.connect(DB_PATH)
    db.execute("""
        CREATE TABLE IF NOT EXISTS city_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            module TEXT NOT NULL,
            record_key TEXT NOT NULL,
            payload TEXT NOT NULL,
            updated_at INTEGER NOT NULL,
            UNIQUE(module, record_key)
        )
    """)
    return db

class CityRecord(BaseModel):
    module: str = Field(min_length=2, max_length=40)
    record_key: str = Field(min_length=1, max_length=120)
    payload: dict

@router.put("/api/city/records")
def save_record(record: CityRecord):
    if record.module not in {
        "emergency", "parking", "infrastructure",
        "environment", "simulation"
    }:
        raise HTTPException(400, "Unsupported module")

    with connect() as db:
        db.execute("""
            INSERT INTO city_records(module, record_key, payload, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(module, record_key) DO UPDATE SET
                payload=excluded.payload,
                updated_at=excluded.updated_at
        """, (
            record.module,
            record.record_key,
            json.dumps(record.payload),
            int(time.time())
        ))

    return {"saved": True, "module": record.module}

@router.get("/api/city/records/{module}")
def get_records(module: str):
    if module not in {
        "emergency", "parking", "infrastructure",
        "environment", "simulation"
    }:
        raise HTTPException(400, "Unsupported module")

    with connect() as db:
        rows = db.execute(
            "SELECT record_key, payload, updated_at FROM city_records WHERE module=?",
            (module,)
        ).fetchall()

    return {
        "module": module,
        "records": [
            {
                "key": row[0],
                "payload": json.loads(row[1]),
                "updated_at": row[2]
            }
            for row in rows
        ]
    }
