const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export async function getCityLiveData() {
  const response = await fetch(`${API_BASE}/api/city/live`);

  if (!response.ok) {
    throw new Error(`City API error: ${response.status}`);
  }

  return response.json();
}

export function calculateCongestion(traffic) {
  const current = Number(traffic?.data?.current_speed);
  const freeFlow = Number(traffic?.data?.free_flow_speed);

  if (!Number.isFinite(current) || !Number.isFinite(freeFlow) || freeFlow <= 0) {
    return null;
  }

  return Math.max(0, Math.min(100,
    Math.round((1 - current / freeFlow) * 100)
  ));
}

export function buildCityMetrics(data) {
  const traffic = data?.traffic;
  const weather = data?.weather;

  const congestion = calculateCongestion(traffic);

  return {
    currentSpeed: traffic?.data?.current_speed ?? null,
    freeFlowSpeed: traffic?.data?.free_flow_speed ?? null,
    congestion,
    trafficStatus:
      congestion === null ? "UNAVAILABLE" :
      congestion >= 70 ? "HEAVY" :
      congestion >= 40 ? "MODERATE" : "FREE FLOW",

    temperature: weather?.data?.temperature_2m ?? null,
    humidity: weather?.data?.relative_humidity_2m ?? null,
    rainfall: weather?.data?.rain ?? null,
    windSpeed: weather?.data?.wind_speed_10m ?? null,

    trafficAvailable: traffic?.status === "live",
    weatherAvailable: weather?.status === "live",
    updatedAt: data?.updated_at ?? null
  };
}
