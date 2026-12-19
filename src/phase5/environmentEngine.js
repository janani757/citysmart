export const initialEnvironment = [
  { id: "ENV-01", area: "Central District", aqi: 72, pm25: 21, pm10: 39, co2: 420, temperature: 31, humidity: 64, rainfall: 8, wind: 12, trees: 28, drainage: 72 },
  { id: "ENV-02", area: "Market District", aqi: 156, pm25: 61, pm10: 104, co2: 590, temperature: 33, humidity: 58, rainfall: 12, wind: 8, trees: 12, drainage: 48 },
  { id: "ENV-03", area: "Business District", aqi: 112, pm25: 43, pm10: 78, co2: 510, temperature: 32, humidity: 61, rainfall: 18, wind: 10, trees: 19, drainage: 65 },
  { id: "ENV-04", area: "Green District", aqi: 42, pm25: 11, pm10: 24, co2: 390, temperature: 29, humidity: 70, rainfall: 24, wind: 15, trees: 68, drainage: 88 },
  { id: "ENV-05", area: "North District", aqi: 91, pm25: 29, pm10: 51, co2: 455, temperature: 30, humidity: 67, rainfall: 36, wind: 9, trees: 35, drainage: 55 }
];

export function getAqiLabel(aqi) {
  if (aqi <= 50) return { label: "GOOD", color: "#4ade80" };
  if (aqi <= 100) return { label: "MODERATE", color: "#facc15" };
  if (aqi <= 150) return { label: "UNHEALTHY FOR SENSITIVE GROUPS", color: "#fb923c" };
  if (aqi <= 200) return { label: "UNHEALTHY", color: "#f87171" };
  if (aqi <= 300) return { label: "VERY UNHEALTHY", color: "#c084fc" };
  return { label: "HAZARDOUS", color: "#ef4444" };
}

export function getFloodRisk(rainfall, drainage) {
  const riskScore = Math.max(0, Math.min(100,
    Math.round(rainfall * 1.5 + (100 - drainage) * 0.55)
  ));

  if (riskScore >= 75) return { score: riskScore, label: "HIGH" };
  if (riskScore >= 45) return { score: riskScore, label: "MEDIUM" };
  return { score: riskScore, label: "LOW" };
}

export function getEnvironmentSummary(areas) {
  const count = areas.length || 1;
  return {
    averageAqi: Math.round(areas.reduce((s, a) => s + a.aqi, 0) / count),
    averageTemperature: (areas.reduce((s, a) => s + a.temperature, 0) / count).toFixed(1),
    averageTrees: Math.round(areas.reduce((s, a) => s + a.trees, 0) / count),
    highPollution: areas.filter(a => a.aqi > 150).length,
    highFloodRisk: areas.filter(a => getFloodRisk(a.rainfall, a.drainage).label === "HIGH").length
  };
}

export function updateEnvironmentArea(areas, id, changes) {
  return areas.map(area => area.id === id ? { ...area, ...changes } : area);
}
