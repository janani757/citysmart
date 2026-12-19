export function runCityScenario({ metrics = {}, scenario = "normal" }) {
  const speed = Number(metrics.speed);
  const congestion = Number(metrics.congestion);
  const rainfall = Number(metrics.rainfall);

  const base = {
    speed: Number.isFinite(speed) ? speed : null,
    congestion: Number.isFinite(congestion) ? congestion : null,
    rainfall: Number.isFinite(rainfall) ? rainfall : null
  };

  const factors = {
    normal: { speed: 1, congestion: 1, flood: 1 },
    traffic_surge: { speed: 0.65, congestion: 1.35, flood: 1 },
    road_closure: { speed: 0.7, congestion: 1.3, flood: 1 },
    heavy_rain: { speed: 0.8, congestion: 1.15, flood: 1.5 },
    emergency_priority: { speed: 1.1, congestion: 0.9, flood: 1 }
  };

  const factor = factors[scenario] || factors.normal;

  return {
    scenario,
    baseline: base,
    projectedSpeed: base.speed === null
      ? null : Math.max(0, Math.round(base.speed * factor.speed)),
    projectedCongestion: base.congestion === null
      ? null : Math.min(100, Math.round(base.congestion * factor.congestion)),
    rainfallRisk: base.rainfall === null
      ? "UNAVAILABLE"
      : base.rainfall * factor.flood >= 25 ? "HIGH"
      : base.rainfall * factor.flood >= 10 ? "MODERATE" : "LOW",
    classification: "SIMULATED_SCENARIO",
    generatedAt: new Date().toISOString()
  };
}
