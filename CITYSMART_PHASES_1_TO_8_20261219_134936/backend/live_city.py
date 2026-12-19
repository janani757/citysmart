import os
import time
import httpx
from pathlib import Path
from dotenv import load_dotenv
from fastapi import APIRouter

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

router = APIRouter()
cache = {"time": 0, "data": None}

LATITUDE = 28.6315
LONGITUDE = 77.2167

@router.get("/api/city/live")
async def get_city_live():
    now = time.time()

    if cache["data"] and now - cache["time"] < 45:
        return cache["data"]

    result = {
        "city": "Connaught Place, New Delhi",
        "updated_at": int(now),
        "traffic": {"status": "unavailable", "data": None},
        "weather": {"status": "unavailable", "data": None},
        "parking": {"status": "simulation", "data": None},
        "environment": {"status": "simulation", "data": None},
    }

    async with httpx.AsyncClient(timeout=15) as client:

        key = os.getenv("TOMTOM_API_KEY")

        if key:
            try:
                response = await client.get(
                    "https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json",
                    params={
                        "key": key,
                        "point": f"{LATITUDE},{LONGITUDE}"
                    }
                )
                response.raise_for_status()
                flow = response.json().get("flowSegmentData", {})

                result["traffic"] = {
                    "status": "live",
                    "data": {
                        "current_speed": flow.get("currentSpeed"),
                        "free_flow_speed": flow.get("freeFlowSpeed"),
                        "travel_time": flow.get("currentTravelTime"),
                        "confidence": flow.get("confidence"),
                        "road_closure": flow.get("roadClosure"),
                    }
                }
            except Exception as error:
                result["traffic"]["error"] = str(error)[:200]

        try:
            response = await client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": LATITUDE,
                    "longitude": LONGITUDE,
                    "current": (
                        "temperature_2m,relative_humidity_2m,"
                        "precipitation,rain,wind_speed_10m,weather_code"
                    ),
                    "timezone": "Asia/Kolkata"
                }
            )
            response.raise_for_status()

            result["weather"] = {
                "status": "live",
                "data": response.json().get("current")
            }
        except Exception as error:
            result["weather"]["error"] = str(error)[:200]

    result["overall_status"] = (
        "live"
        if result["traffic"]["status"] == "live"
        or result["weather"]["status"] == "live"
        else "degraded"
    )

    cache["time"] = now
    cache["data"] = result

    return result
