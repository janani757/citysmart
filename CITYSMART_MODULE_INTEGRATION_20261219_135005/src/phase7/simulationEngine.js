export const baseCity = {
  congestion: 42,
  averageSpeed: 38,
  activeIncidents: 2,
  rainfall: 12,
  drainage: 75,
  roadAvailability: 100,
  emergencyPriority: false
};

export const scenarios = [
  {
    id: "road-closure",
    name: "Road Closure",
    description: "Simulate a major road being unavailable.",
    apply: city => ({
      ...city,
      congestion: Math.min(100, city.congestion + 28),
      averageSpeed: Math.max(5, city.averageSpeed - 14),
      roadAvailability: Math.max(0, city.roadAvailability - 18)
    })
  },
  {
    id: "emergency",
    name: "Emergency Vehicle Priority",
    description: "Simulate traffic signal priority for an emergency vehicle.",
    apply: city => ({
      ...city,
      emergencyPriority: true,
      congestion: Math.max(0, city.congestion - 12),
      averageSpeed: Math.min(100, city.averageSpeed + 9)
    })
  },
  {
    id: "heavy-rain",
    name: "Heavy Rainfall",
    description: "Simulate intense rainfall and drainage pressure.",
    apply: city => ({
      ...city,
      rainfall: Math.min(300, city.rainfall + 85),
      congestion: Math.min(100, city.congestion + 12)
    })
  },
  {
    id: "traffic-surge",
    name: "Traffic Surge",
    description: "Simulate a sudden increase in vehicle demand.",
    apply: city => ({
      ...city,
      congestion: Math.min(100, city.congestion + 25),
      averageSpeed: Math.max(5, city.averageSpeed - 12)
    })
  }
];

export function calculateFloodRisk(city) {
  const score = Math.max(0, Math.min(100,
    Math.round(city.rainfall * 0.65 + (100 - city.drainage) * 0.55)
  ));

  return {
    score,
    label: score >= 70 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW"
  };
}

export function calculateCityStatus(city) {
  const flood = calculateFloodRisk(city);
  const score = Math.max(0, Math.min(100, Math.round(
    100 -
    city.congestion * 0.35 -
    (100 - city.roadAvailability) * 0.2 -
    flood.score * 0.25 -
    city.activeIncidents * 4
  )));

  return {
    score,
    label: score >= 75 ? "STABLE" : score >= 50 ? "CAUTION" : "CRITICAL",
    flood
  };
}

export function applyScenario(city, scenarioId) {
  const scenario = scenarios.find(item => item.id === scenarioId);
  return scenario ? scenario.apply(city) : city;
}

export function compareCities(before, after) {
  return {
    congestion: after.congestion - before.congestion,
    speed: after.averageSpeed - before.averageSpeed,
    rainfall: after.rainfall - before.rainfall,
    roadAvailability: after.roadAvailability - before.roadAvailability,
    health: calculateCityStatus(after).score - calculateCityStatus(before).score
  };
}
