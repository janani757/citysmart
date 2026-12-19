const API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://citysmart.onrender.com").replace(/\/$/, "");
const BASE = `${API_BASE}/api/city-intelligence`;

async function request(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(`CitySmart API ${response.status}: ${message}`);
  }
  return response.json();
}

export const getParkingStatus = () => request("/parking");
export const getInfrastructureStatus = () => request("/infrastructure");

export const getEnvironmentalStatus = (location) =>
  request(`/environment?location=${encodeURIComponent(location)}`);

export const runCityScenario = ({
  scenario,
  baselineSpeed = 30,
  baselineCongestion = 30,
  rainfallMm = 0,
}) => {
  const params = new URLSearchParams({
    scenario,
    baseline_speed: String(baselineSpeed),
    baseline_congestion: String(baselineCongestion),
    rainfall_mm: String(rainfallMm),
  });
  return request(`/simulation/run?${params}`, { method: "POST" });
};

export const getCityIntelligenceHealth = () => request("/health");
