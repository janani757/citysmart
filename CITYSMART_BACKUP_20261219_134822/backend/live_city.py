import os
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

router = APIRouter()
_cache = {"time": 0, "data": None}
CACHE_SECONDS = 45

CITY = {
    "name": "Connaught Place",
    "city": "New Delhi",
    "latitude": 28.6315,
    "longitude": 77.2167,
}

@router.get("/api/city/live")
async def city_live_data():
    now = time.time()

    if _cache["data"] and now - _cache["time"] < CACHE_SECONDS:
        return _cache["data"]

    result = {
        "city": CITY,
        "updated_at": int(now),
        "refresh_seconds": CACHE_SECONDS,
        "traffic": {
            "status": "unavailable",
            "source": "TomTom Traffic Flow API",
            "is_live": False,
            "data": None,
        },
        "weather": {
            "status": "unavailable",
            "source": "Open-Meteo",
            "is_live": False,
            "data": None,
        },
    }

    async with httpx.AsyncClient(timeout=12.0) as client:

        tomtom_key = os.getenv("TOMTOM_API_KEY")
        if tomtom_key:
            try:
                url = (
                    "https://api.tomtom.com/traffic/services/4/"
                    "flowSegmentData/absolute/10/json"
                )
                response = await client.get(
                    url,
                    params={
                        "key": tomtom_key,
                        "point": f'{CITY["latitude"]},{CITY["longitude"]}',
                    },
                )
                response.raise_for_status()
                payload = response.json()
                flow = payload.get("flowSegmentData", {})

                result["traffic"] = {
                    "status": "live",
                    "source": "TomTom Traffic Flow API",
                    "is_live": True,
                    "data": {
                        "current_speed_kmh": flow.get("currentSpeed"),
                        "free_flow_speed_kmh": flow.get("freeFlowSpeed"),
                        "current_travel_time_seconds": flow.get("currentTravelTime"),
                        "free_flow_travel_time_seconds": flow.get("freeFlowTravelTime"),
                        "confidence": flow.get("confidence"),
                        "road_closed": flow.get("roadClosure"),
                        "coordinates": flow.get("coordinates"),
                    },
                }
            except Exception as exc:
                result["traffic"]["error"] = str(exc)[:240]

        try:
            weather_url = "https://api.open-meteo.com/v1/forecast"
            response = await client.get(
                weather_url,
                params={
                    "latitude": CITY["latitude"],
                    "longitude": CITY["longitude"],
                    "current": (
                        "temperature_2m,relative_humidity_2m,"
                        "precipitation,rain,wind_speed_10m,weather_code"
                    ),
                    "timezone": "Asia/Kolkata",
                },
            )
            response.raise_for_status()
            payload = response.json()

            result["weather"] = {
                "status": "live",
                "source": "Open-Meteo",
                "is_live": True,
                "data": payload.get("current"),
            }
        except Exception as exc:
            result["weather"]["error"] = str(exc)[:240]

    result["overall_status"] = (
        "live"
        if result["traffic"]["is_live"] or result["weather"]["is_live"]
        else "degraded"
    )

    _cache["time"] = now
    _cache["data"] = result
    return result
