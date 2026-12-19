import os
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import APIRouter, Query
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/api/city-intelligence", tags=["City Intelligence"])

SAMPLE_PARKING = [
    {"id": "PARK-01", "name": "Central Plaza", "capacity": 120, "occupied": 86, "ev_total": 8, "ev_available": 3},
    {"id": "PARK-02", "name": "Market Street", "capacity": 80, "occupied": 62, "ev_total": 8, "ev_available": 4},
    {"id": "PARK-03", "name": "Business Hub", "capacity": 150, "occupied": 91, "ev_total": 20, "ev_available": 11},
    {"id": "PARK-04", "name": "Parkside", "capacity": 60, "occupied": 24, "ev_total": 10, "ev_available": 4},
]

SAMPLE_ASSETS = [
    {"id": "AST-01", "name": "Street Lighting", "status": "operational"},
    {"id": "AST-02", "name": "Water Pump", "status": "operational"},
    {"id": "AST-03", "name": "Traffic Signal", "status": "operational"},
    {"id": "AST-04", "name": "Drainage Monitor", "status": "fault"},
    {"id": "AST-05", "name": "Public EV Charger", "status": "maintenance"},
]


def timestamp():
    return datetime.now(timezone.utc).isoformat()


async def geocode_location(client, location):
    response = await client.get(
        "https://geocoding-api.open-meteo.com/v1/search",
        params={"name": location, "count": 1, "language": "en", "format": "json"},
        timeout=15,
    )
    response.raise_for_status()
    results = response.json().get("results") or []
    if not results:
        return None
    item = results[0]
    return {
        "name": item.get("name"),
        "admin1": item.get("admin1"),
        "country": item.get("country"),
        "latitude": item.get("latitude"),
        "longitude": item.get("longitude"),
    }


@router.get("/health")
async def intelligence_health():
    return {
        "status": "ok",
        "service": "CitySmart Live Modules",
        "timestamp": timestamp(),
    }


@router.get("/parking")
async def parking_status():
    # No parking occupancy sensor/API is configured yet.
    lots = [dict(item) for item in SAMPLE_PARKING]
    capacity = sum(x["capacity"] for x in lots)
    occupied = sum(x["occupied"] for x in lots)
    available = capacity - occupied
    ev_total = sum(x["ev_total"] for x in lots)
    ev_available = sum(x["ev_available"] for x in lots)

    return {
        "source": "SAMPLE DATA",
        "is_live": False,
        "updated_at": timestamp(),
        "summary": {
            "total_capacity": capacity,
            "occupied": occupied,
            "available": available,
            "occupancy_percent": round(occupied / capacity * 100, 1) if capacity else 0,
            "ev_total": ev_total,
            "ev_available": ev_available,
        },
        "parking_locations": lots,
        "notice": "Live parking sensors or a parking provider API are not connected. Values are illustrative sample data.",
    }


@router.get("/infrastructure")
async def infrastructure_status():
    assets = [dict(item) for item in SAMPLE_ASSETS]
    counts = {
        "operational": sum(x["status"] == "operational" for x in assets),
        "fault": sum(x["status"] == "fault" for x in assets),
        "maintenance": sum(x["status"] == "maintenance" for x in assets),
    }
    return {
        "source": "SAMPLE DATA",
        "is_live": False,
        "updated_at": timestamp(),
        "summary": counts,
        "assets": assets,
        "notice": "Connect municipal asset/IoT feeds to replace these illustrative records.",
    }


@router.get("/environment")
async def environment_status(location: str = Query(..., min_length=2, max_length=100)):
    async with httpx.AsyncClient() as client:
        place = await geocode_location(client, location)
        if not place:
            return {
                "source": "UNAVAILABLE",
                "is_live": False,
                "location": location,
                "updated_at": timestamp(),
                "error": "Location could not be found.",
            }

        lat, lon = place["latitude"], place["longitude"]
        result = {
            "location": place,
            "source": "OPEN-METEO",
            "is_live": True,
            "updated_at": timestamp(),
            "weather": None,
            "air_quality": None,
            "availability": {},
        }

        try:
            weather_response = await client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m",
                    "timezone": "auto",
                },
                timeout=20,
            )
            weather_response.raise_for_status()
            result["weather"] = weather_response.json().get("current")
            result["availability"]["weather"] = True
        except Exception:
            result["availability"]["weather"] = False

        try:
            air_response = await client.get(
                "https://air-quality-api.open-meteo.com/v1/air-quality",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "european_aqi,us_aqi,pm10,pm2_5,nitrogen_dioxide",
                    "timezone": "auto",
                },
                timeout=20,
            )
            air_response.raise_for_status()
            result["air_quality"] = air_response.json().get("current")
            result["availability"]["air_quality"] = result["air_quality"] is not None
        except Exception:
            result["availability"]["air_quality"] = False

        result["source_status"] = (
            "LIVE DATA" if any(result["availability"].values()) else "PARTIAL / UNAVAILABLE"
        )
        result["notice"] = (
            "Weather and air-quality model data are location-based estimates, not local street sensors. "
            "Flood risk and green coverage are not measured by this endpoint."
        )
        return result


@router.post("/simulation/run")
async def run_city_scenario(
    scenario: str = Query(..., pattern="^(road_closure|emergency_priority|heavy_rain|traffic_surge)$"),
    baseline_speed: float = Query(30, ge=0, le=200),
    baseline_congestion: float = Query(30, ge=0, le=100),
    rainfall_mm: float = Query(0, ge=0, le=500),
):
    # Scenario effects are illustrative model outputs, not live predictions.
    effects = {
        "road_closure": {"speed": -12, "congestion": 22, "road": -20, "flood": 0},
        "emergency_priority": {"speed": 2, "congestion": -5, "road": 0, "flood": 0},
        "heavy_rain": {"speed": -8, "congestion": 15, "road": -5, "flood": 25},
        "traffic_surge": {"speed": -10, "congestion": 25, "road": 0, "flood": 0},
    }
    effect = effects[scenario]
    speed = max(0, baseline_speed + effect["speed"])
    congestion = max(0, min(100, baseline_congestion + effect["congestion"]))
    road_availability = max(0, min(100, 100 + effect["road"]))
    flood_score = max(0, min(100, rainfall_mm * 1.5 + effect["flood"]))
    health = max(0, min(100, round(100 - congestion * 0.45 - flood_score * 0.25 - (100 - road_availability) * 0.3)))

    return {
        "source": "SIMULATION",
        "is_live": False,
        "scenario": scenario,
        "updated_at": timestamp(),
        "baseline": {
            "average_speed_kmh": baseline_speed,
            "congestion_percent": baseline_congestion,
            "rainfall_mm": rainfall_mm,
            "road_availability_percent": 100,
        },
        "result": {
            "average_speed_kmh": round(speed, 1),
            "congestion_percent": round(congestion, 1),
            "rainfall_mm": rainfall_mm,
            "road_availability_percent": round(road_availability, 1),
            "flood_risk_score": round(flood_score, 1),
            "city_health_score": health,
        },
        "notice": "Illustrative scenario calculation. It does not control real traffic signals or emergency services.",
    }
