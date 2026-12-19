const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function classifyCongestion(score) {
  if (score >= 80) return "CRITICAL";
  if (score >= 60) return "HIGH";
  if (score >= 35) return "MODERATE";
  return "LOW";
}

export function estimateCongestion(speed, freeFlowSpeed) {
  if (!Number.isFinite(speed) || !Number.isFinite(freeFlowSpeed) || freeFlowSpeed <= 0) {
    return null;
  }

  return clamp(Math.round((1 - speed / freeFlowSpeed) * 100), 0, 100);
}

export function predictTraffic(history = []) {
  const values = history
    .map(Number)
    .filter(v => Number.isFinite(v) && v >= 0 && v <= 100);

  if (values.length === 0) {
    return {
      available: false,
      reason: "Waiting for traffic observations",
      predictions: []
    };
  }

  const recent = values.slice(-12);
  const weights = recent.map((_, i) => i + 1);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const average = recent.reduce((sum, value, i) =>
    sum + value * weights[i], 0) / totalWeight;

  const changes = recent.slice(1).map((value, i) => value - recent[i]);
  const trend = changes.length
    ? changes.reduce((a, b) => a + b, 0) / changes.length
    : 0;

  const predictions = [15, 30].map(minutes => {
    const score = clamp(Math.round(average + trend * (minutes / 5)), 0, 100);

    return {
      minutes,
      congestion: score,
      severity: classifyCongestion(score)
    };
  });

  return {
    available: true,
    method: "Weighted traffic trend forecast",
    confidence: recent.length >= 6 ? "Moderate" : "Limited",
    observations: recent.length,
    current: Math.round(average),
    trend: Number(trend.toFixed(2)),
    predictions
  };
}

export function recommendRoutes(routes = []) {
  return routes
    .filter(route =>
      Number.isFinite(Number(route.duration)) &&
      Number.isFinite(Number(route.congestion))
    )
    .map(route => ({
      ...route,
      duration: Number(route.duration),
      congestion: Number(route.congestion)
    }))
    .sort((a, b) => a.duration - b.duration);
}

export function buildTrafficAnalytics(roads = []) {
  const valid = roads.filter(road =>
    Number.isFinite(Number(road.congestion))
  );

  if (!valid.length) {
    return { available: false, totalRoads: 0 };
  }

  const scores = valid.map(road => Number(road.congestion));

  return {
    available: true,
    totalRoads: valid.length,
    averageCongestion: Math.round(
      scores.reduce((a, b) => a + b, 0) / scores.length
    ),
    criticalRoads: valid.filter(r => Number(r.congestion) >= 80).length,
    highTrafficRoads: valid.filter(r => Number(r.congestion) >= 60).length
  };
}
