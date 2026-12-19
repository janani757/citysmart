import React from "react";

export default function SimulationImpactAnalysis({ simulation }) {
  if (!simulation?.baseline || !simulation?.result) return null;

  const before = simulation.baseline;
  const after = simulation.result;

  const metrics = [
    {
      label: "Average Speed",
      key: "average_speed_kmh",
      unit: " km/h",
      better: "higher",
    },
    {
      label: "Traffic Congestion",
      key: "congestion_percent",
      unit: "%",
      better: "lower",
    },
    {
      label: "Road Availability",
      key: "road_availability_percent",
      unit: "%",
      better: "higher",
    },
  ];

  const getImpact = (oldValue, newValue, better) => {
    const difference = newValue - oldValue;
    const percent = oldValue !== 0
      ? (difference / Math.abs(oldValue)) * 100
      : null;

    const improved =
      better === "higher" ? difference > 0 : difference < 0;

    const worsened =
      better === "higher" ? difference < 0 : difference > 0;

    return {
      difference,
      percent,
      improved,
      worsened,
    };
  };

  const card = {
    background: "#142338",
    border: "1px solid #30445e",
    borderRadius: 12,
    padding: 13,
  };

  const muted = { color: "#9aadc4", fontSize: 12 };
  const number = { fontSize: 19, fontWeight: 700 };

  const scenarioNames = {
    road_closure: "Road Closure",
    emergency_priority: "Emergency Priority",
    heavy_rain: "Heavy Rain",
    traffic_surge: "Traffic Surge",
  };

  const impacts = metrics.map((metric) => ({
    ...metric,
    before: Number(before[metric.key] ?? 0),
    after: Number(after[metric.key] ?? 0),
    impact: getImpact(
      Number(before[metric.key] ?? 0),
      Number(after[metric.key] ?? 0),
      metric.better
    ),
  }));

  const improvedCount = impacts.filter(x => x.impact.improved).length;
  const worsenedCount = impacts.filter(x => x.impact.worsened).length;

  return (
    <section style={{ marginTop: 16, display: "grid", gap: 12 }}>
      <div>
        <div style={{ fontSize: 16, fontWeight: 800 }}>
          Before vs After Analysis
        </div>
        <div style={muted}>
          {scenarioNames[simulation.scenario] || simulation.scenario}
          {" · Illustrative simulation"}
        </div>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))",
        gap: 9
      }}>
        {impacts.map((item) => {
          const good = item.impact.improved;
          const bad = item.impact.worsened;
          const color = good ? "#65dfa9" : bad ? "#ff8585" : "#c1cddd";

          return (
            <div key={item.key} style={card}>
              <div style={muted}>{item.label}</div>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                marginTop: 9,
                flexWrap: "wrap"
              }}>
                <span style={number}>
                  {item.before}{item.unit}
                </span>
                <span style={muted}>→</span>
                <span style={{ ...number, color }}>
                  {item.after}{item.unit}
                </span>
              </div>
              <div style={{ color, fontSize: 12, marginTop: 8 }}>
                {item.impact.difference > 0 ? "+" : ""}
                {item.impact.difference.toFixed(1)}{item.unit}
                {item.impact.percent !== null
                  ? ` (${item.impact.percent > 0 ? "+" : ""}${item.impact.percent.toFixed(1)}%)`
                  : ""}
              </div>
              <div style={{ ...muted, marginTop: 4 }}>
                {good ? "Improved" : bad ? "Deteriorated" : "No change"}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{
        ...card,
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))",
        gap: 12
      }}>
        <div>
          <div style={muted}>Flood Risk Score</div>
          <div style={number}>
            {after.flood_risk_score ?? "N/A"}
          </div>
        </div>
        <div>
          <div style={muted}>City Health Score</div>
          <div style={number}>
            {after.city_health_score ?? "N/A"}
          </div>
        </div>
        <div>
          <div style={muted}>Rainfall</div>
          <div style={number}>
            {after.rainfall_mm ?? "N/A"} mm
          </div>
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, marginBottom: 9 }}>
          Scenario Impact Analysis
        </div>
        <p style={{ ...muted, lineHeight: 1.7, margin: 0 }}>
          The {scenarioNames[simulation.scenario] || simulation.scenario}
          {" scenario produced "}
          {improvedCount} improved and {worsenedCount} deteriorated
          traffic/infrastructure indicators compared with the baseline.
          {" "}
          {after.average_speed_kmh < before.average_speed_kmh
            ? "Average speed decreased, indicating slower movement."
            : after.average_speed_kmh > before.average_speed_kmh
              ? "Average speed increased in this simulated scenario."
              : "Average speed remained unchanged."}
          {" "}
          {after.congestion_percent > before.congestion_percent
            ? "Congestion increased and may require traffic management attention."
            : after.congestion_percent < before.congestion_percent
              ? "Congestion decreased in this scenario."
              : "Congestion remained unchanged."}
        </p>
      </div>

      <div style={{
        ...muted,
        padding: 10,
        borderRadius: 8,
        background: "#302b1e",
        color: "#f1cd8b",
        lineHeight: 1.6
      }}>
        These are calculated scenario outputs, not actual city sensor
        measurements or predictions guaranteed to occur in the real world.
        No real traffic signals or emergency services are controlled.
      </div>
    </section>
  );
}
