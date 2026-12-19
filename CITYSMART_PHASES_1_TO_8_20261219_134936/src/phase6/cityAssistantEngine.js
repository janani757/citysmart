export const citySnapshot = {
  traffic: {
    status: "MODERATE",
    congestion: 64,
    averageSpeed: 28,
    congestedAreas: ["Market District", "Business District"]
  },
  emergency: {
    activeIncidents: 3,
    availableAmbulances: 1,
    pendingIncidents: 2
  },
  parking: {
    totalSlots: 410,
    occupied: 263,
    available: 147,
    evChargingAvailable: 22
  },
  infrastructure: {
    totalAssets: 5,
    operational: 3,
    faults: 1,
    maintenance: 1
  },
  environment: {
    averageAqi: 95,
    highPollutionAreas: ["Market District"],
    floodRiskAreas: ["North District"],
    averageTemperature: 31
  }
};

const normalise = value => value.toLowerCase().trim();

export function getCityHealth(data = citySnapshot) {
  let score = 100;
  score -= Math.min(25, data.traffic.congestion * 0.2);
  score -= Math.min(20, data.emergency.pendingIncidents * 5);
  score -= Math.min(20, data.infrastructure.faults * 8);
  score -= Math.min(20, data.environment.highPollutionAreas.length * 8);
  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    score,
    status: score >= 80 ? "HEALTHY" : score >= 60 ? "NEEDS ATTENTION" : "CRITICAL"
  };
}

export function getCityRecommendations(data = citySnapshot) {
  const recommendations = [];

  if (data.traffic.congestion >= 60) {
    recommendations.push({
      priority: "HIGH",
      title: "Traffic congestion",
      detail: `Review traffic flow around ${data.traffic.congestedAreas.join(" and ")}.`
    });
  }

  if (data.emergency.pendingIncidents > 0) {
    recommendations.push({
      priority: "CRITICAL",
      title: "Emergency response",
      detail: `${data.emergency.pendingIncidents} incidents need response review.`
    });
  }

  if (data.infrastructure.faults > 0) {
    recommendations.push({
      priority: "MEDIUM",
      title: "Infrastructure maintenance",
      detail: `${data.infrastructure.faults} assets are reporting faults.`
    });
  }

  if (data.environment.highPollutionAreas.length > 0) {
    recommendations.push({
      priority: "HIGH",
      title: "Air quality",
      detail: `Review pollution in ${data.environment.highPollutionAreas.join(", ")}.`
    });
  }

  if (data.environment.floodRiskAreas.length > 0) {
    recommendations.push({
      priority: "HIGH",
      title: "Flood risk",
      detail: `Monitor rainfall and drainage in ${data.environment.floodRiskAreas.join(", ")}.`
    });
  }

  return recommendations;
}

export function answerCityQuestion(question, data = citySnapshot) {
  const q = normalise(question);
  const health = getCityHealth(data);
  const recommendations = getCityRecommendations(data);

  if (!q) return "Ask me about traffic, emergencies, parking, pollution, infrastructure or city health.";

  if (q.includes("help") || q.includes("what can you do")) {
    return "I can summarize city traffic, active emergency incidents, parking availability, infrastructure faults, environmental alerts and overall city health.";
  }

  if (q.includes("health") || q.includes("overall") || q.includes("city status")) {
    return `Current demo City Health Score: ${health.score}/100 (${health.status}). There are ${recommendations.length} areas needing attention.`;
  }

  if (q.includes("traffic") || q.includes("congestion") || q.includes("road")) {
    return `Demo traffic status is ${data.traffic.status}. Congestion indicator: ${data.traffic.congestion}%. Average simulated speed: ${data.traffic.averageSpeed} km/h. Areas to review: ${data.traffic.congestedAreas.join(", ")}.`;
  }

  if (q.includes("emergency") || q.includes("ambulance") || q.includes("incident")) {
    return `There are ${data.emergency.activeIncidents} active demo incidents, ${data.emergency.pendingIncidents} pending response and ${data.emergency.availableAmbulances} available demo ambulance(s).`;
  }

  if (q.includes("parking") || q.includes("slot") || q.includes("ev charger")) {
    return `Demo parking availability: ${data.parking.available} of ${data.parking.totalSlots} slots. ${data.parking.occupied} are occupied. Available EV charging points: ${data.parking.evChargingAvailable}.`;
  }

  if (q.includes("pollution") || q.includes("aqi") || q.includes("air quality")) {
    return `Average demo AQI: ${data.environment.averageAqi}. Areas needing air-quality review: ${data.environment.highPollutionAreas.join(", ") || "None"}.`;
  }

  if (q.includes("flood") || q.includes("rain")) {
    return `Demo flood-risk areas: ${data.environment.floodRiskAreas.join(", ") || "None"}. Review rainfall and drainage readings before taking action.`;
  }

  if (q.includes("infrastructure") || q.includes("streetlight") || q.includes("maintenance") || q.includes("signal")) {
    return `There are ${data.infrastructure.totalAssets} tracked demo assets: ${data.infrastructure.operational} operational, ${data.infrastructure.faults} with faults and ${data.infrastructure.maintenance} under maintenance.`;
  }

  if (q.includes("recommend") || q.includes("suggest") || q.includes("what should")) {
    return recommendations.length
      ? recommendations.map(r => `${r.priority}: ${r.title} — ${r.detail}`).join("\n")
      : "No demo alerts currently need attention.";
  }

  return "I couldn't identify that topic. Try asking about traffic, emergency incidents, parking, pollution, flood risk, infrastructure or city health.";
}
