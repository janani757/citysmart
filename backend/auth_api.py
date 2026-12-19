import os
import sqlite3
import hashlib
import hmac
import secrets
import base64
import json
import time
from pathlib import Path
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Header, Depends
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "data" / "city_platform.db"
SECRET = os.getenv("CITY_AUTH_SECRET", "")

def connection():
    DB.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c

def initialize():
    with connection() as c:
        c.execute("""
        CREATE TABLE IF NOT EXISTS users(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
        """)
        c.execute("""
        CREATE TABLE IF NOT EXISTS city_records(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER,
          kind TEXT NOT NULL,
          payload TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
        """)
        c.commit()

initialize()

def encode(value):
    return base64.urlsafe_b64encode(value).decode().rstrip("=")

def decode(value):
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))

def hash_password(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    derived = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), salt, 310000
    )
    return encode(salt) + "." + encode(derived)

def verify_password(password, stored):
    try:
        salt_text, hash_text = stored.split(".")
        salt = decode(salt_text)
        expected = decode(hash_text)
        actual = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), salt, 310000
        )
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False

def create_token(user_id):
    if not SECRET or len(SECRET) < 32:
        raise HTTPException(
            503,
            "Configure CITY_AUTH_SECRET with a random secret of at least 32 characters"
        )
    payload = encode(json.dumps({
        "sub": user_id,
        "exp": int(time.time()) + 86400
    }).encode())
    signature = encode(hmac.new(
        SECRET.encode(), payload.encode(), hashlib.sha256
    ).digest())
    return payload + "." + signature

def current_user(authorization: str = Header(default="")):
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Login required")

    try:
        token = authorization[7:]
        payload, signature = token.split(".")
        expected = encode(hmac.new(
            SECRET.encode(), payload.encode(), hashlib.sha256
        ).digest())

        if not hmac.compare_digest(signature, expected):
            raise ValueError("Invalid signature")

        data = json.loads(decode(payload))
        if data["exp"] < time.time():
            raise ValueError("Expired token")

        with connection() as c:
            user = c.execute(
                "SELECT id,email FROM users WHERE id=?",
                (data["sub"],)
            ).fetchone()

        if not user:
            raise ValueError("User not found")

        return {"id": user["id"], "email": user["email"]}

    except Exception:
        raise HTTPException(401, "Invalid or expired session")

class RegisterBody(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=10, max_length=128)

class LoginBody(BaseModel):
    email: str
    password: str

@router.post("/register")
def register(body: RegisterBody):
    email = body.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(400, "Enter a valid email address")

    try:
        with connection() as c:
            cursor = c.execute(
                "INSERT INTO users(email,password_hash,created_at) VALUES(?,?,?)",
                (
                    email,
                    hash_password(body.password),
                    datetime.now(timezone.utc).isoformat()
                )
            )
            c.commit()
            user_id = cursor.lastrowid
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Email already registered")

    return {
        "token": create_token(user_id),
        "user": {"id": user_id, "email": email}
    }

@router.post("/login")
def login(body: LoginBody):
    email = body.email.strip().lower()

    with connection() as c:
        user = c.execute(
            "SELECT * FROM users WHERE email=?",
            (email,)
        ).fetchone()

    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Invalid email or password")

    return {
        "token": create_token(user["id"]),
        "user": {"id": user["id"], "email": user["email"]}
    }

@router.get("/me")
def me(user=Depends(current_user)):
    return {"user": user, "authenticated": True}
