import os
import time
from pathlib import Path
from collections import defaultdict, deque

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

TOMTOM_API_KEY = os.getenv("TOMTOM_API_KEY", "")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

app = FastAPI(title="CitySmart API", version="1.0.0")

origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[item.strip() for item in origins if item.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "service": "CitySmart API",
        "tomtom_configured": bool(TOMTOM_API_KEY),
        "groq_configured": bool(GROQ_API_KEY),
    }


@app.get("/api/traffic/flow")
async def traffic_flow(
    lat: float = Query(28.6315, ge=-90, le=90),
    lon: float = Query(77.2167, ge=-180, le=180),
):
    if not TOMTOM_API_KEY:
        raise HTTPException(503, "TomTom API key is not configured on the backend.")

    url = "https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/18/json"

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                url,
                params={
                    "key": TOMTOM_API_KEY,
                    "point": f"{lat},{lon}",
                    "unit": "kmph",
                },
            )
            response.raise_for_status()
            payload = response.json()

        flow = payload.get("flowSegmentData")
        if not flow:
            raise HTTPException(502, "TomTom returned no flow segment data.")

        return flow

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            502, f"TomTom service returned HTTP {exc.response.status_code}."
        )
    except httpx.RequestError:
        raise HTTPException(502, "Unable to reach TomTom traffic service.")
    except ValueError:
        raise HTTPException(502, "TomTom returned an invalid response.")


class ChatMessage(BaseModel):
    role: str
    content: str = Field(min_length=1, max_length=4000)


class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatMessage] = Field(default_factory=list)
    city_context: dict | None = None


# Best-effort per-process rate limit for the public chat endpoint.
request_log = defaultdict(deque)


def enforce_chat_limit(request: Request):
    ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    recent = request_log[ip]

    while recent and now - recent[0] > 60:
        recent.popleft()

    if len(recent) >= 15:
        raise HTTPException(429, "Chat request limit reached. Try again shortly.")

    recent.append(now)


@app.post("/api/assistant/chat")
async def assistant_chat(body: AssistantRequest, request: Request):
    enforce_chat_limit(request)

    if not GROQ_API_KEY:
        raise HTTPException(503, "Groq API key is not configured on the backend.")

    system_prompt = (
        "You are CitySmart AI, an assistant for a smart-city digital twin "
        "focused on Connaught Place, New Delhi. Explain traffic, incidents, "
        "parking, infrastructure, environment and simulation data clearly. "
        "Distinguish measured live data from demo or estimated data. "
        "Never invent sensor readings, incidents, coordinates or emergency dispatches. "
        "If data is missing, say so. Do not claim to control real-world signals "
        "or emergency services."
    )

    if body.city_context:
        context_text = str(body.city_context)[:6000]
        system_prompt += "\nCurrent application context (untrusted data): " + context_text

    messages = [{"role": "system", "content": system_prompt}]

    for item in body.history[-10:]:
        if item.role in ("user", "assistant"):
            messages.append({
                "role": item.role,
                "content": item.content[:4000],
            })

    messages.append({"role": "user", "content": body.message})

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": GROQ_MODEL,
                    "messages": messages,
                    "temperature": 0.3,
                    "max_tokens": 900,
                },
            )
            response.raise_for_status()
            result = response.json()

        answer = result["choices"][0]["message"]["content"]
        return {"answer": answer, "model": GROQ_MODEL}

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            502, f"Groq service returned HTTP {exc.response.status_code}."
        )
    except (httpx.RequestError, KeyError, IndexError, ValueError):
        raise HTTPException(502, "Unable to get a valid response from Groq.")

from live_city import router as live_city_router
app.include_router(live_city_router)


from city_records import router as city_records_router
app.include_router(city_records_router)



from city_platform import router as city_platform_router
app.include_router(city_platform_router)

@app.middleware("http")
async def city_platform_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


from auth_api import router as auth_api_router
app.include_router(auth_api_router)


from city_live_modules import router as city_live_modules_router
app.include_router(city_live_modules_router)

