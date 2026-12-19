const API = import.meta.env.VITE_API_BASE_URL || "https://citysmart.onrender.com";

export async function cityRequest(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    throw new Error(`API ${response.status}`);
  }

  return response.json();
}

export const getCityLiveData = () => cityRequest("/api/city/live");

export const getCityOverview = () => cityRequest("/api/city/overview");

export const getCityHistory = () => cityRequest("/api/city/history");

export const sendCityAssistantMessage = (message, context = {}) =>
  cityRequest("/api/assistant/chat", {
    method: "POST",
    body: JSON.stringify({
      message,
      city_context: context,
      history: []
    })
  });

export function calculateCongestion(traffic) {
  const current = Number(traffic?.data?.current_speed);
  const free = Number(traffic?.data?.free_flow_speed);

  if (!Number.isFinite(current) || !Number.isFinite(free) || free <= 0) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round((1 - current / free) * 100)));
}

export function createCityMetrics(data) {
  const congestion = calculateCongestion(data?.traffic);

  return {
    speed: data?.traffic?.data?.current_speed ?? null,
    freeFlowSpeed: data?.traffic?.data?.free_flow_speed ?? null,
    congestion,
    trafficStatus: congestion === null ? "UNAVAILABLE" :
      congestion >= 70 ? "HEAVY" :
      congestion >= 40 ? "MODERATE" : "FREE FLOW",
    temperature: data?.weather?.data?.temperature_2m ?? null,
    humidity: data?.weather?.data?.relative_humidity_2m ?? null,
    rainfall: data?.weather?.data?.rain ?? null,
    windSpeed: data?.weather?.data?.wind_speed_10m ?? null,
    trafficLive: data?.traffic?.status === "live",
    weatherLive: data?.weather?.status === "live"
  };
}
