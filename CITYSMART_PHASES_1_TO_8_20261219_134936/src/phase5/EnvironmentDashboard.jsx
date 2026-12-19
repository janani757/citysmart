import React, { useMemo, useState } from "react";
import useStore from "../store/useStore";
import {
  initialEnvironment,
  getAqiLabel,
  getFloodRisk,
  getEnvironmentSummary,
  updateEnvironmentArea
} from "./environmentEngine";

const css = {
  page: { minHeight: "100vh", background: "#07111b", color: "#e5edf5", padding: 28, fontFamily: "Inter, Segoe UI, sans-serif", boxSizing: "border-box" },
  wrap: { maxWidth: 1400, margin: "auto" },
  muted: { color: "#91a4b8" },
  card: { background: "#101f2d", border: "1px solid #263c50", borderRadius: 14, padding: 20 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14, margin: "20px 0" },
  input: { background: "#091724", color: "#e5edf5", border: "1px solid #38516a", borderRadius: 8, padding: 10, width: "100%", boxSizing: "border-box" },
  button: { background: "#0e7490", color: "white", padding: "10px 15px", border: 0, borderRadius: 8, cursor: "pointer", fontWeight: 700 },
  cell: { padding: 12, borderBottom: "1px solid #263c50", textAlign: "left", fontSize: 13 }
};

function Metric({ title, value, detail }) {
  return <div style={css.card}>
    <div style={css.muted}>{title}</div>
    <div style={{ fontSize: 30, fontWeight: 800, margin: "12px 0 5px" }}>{value}</div>
    <small style={css.muted}>{detail}</small>
  </div>;
}

export default function EnvironmentDashboard() {
  const areas = useStore(s => s.environmentAreas);
  const setAreas = useStore(s => s.setEnvironmentAreas);
  const [selected, setSelected] = useState("ENV-01");
  const [message, setMessage] = useState("");

  const summary = useMemo(() => getEnvironmentSummary(areas), [areas]);
  const selectedArea = areas.find(a => a.id === selected) || areas[0];

  const alerts = areas.flatMap(area => {
    const items = [];
    if (area.aqi > 150) items.push({ area: area.area, level: "HIGH", text: "Air pollution level is high." });
    else if (area.aqi > 100) items.push({ area: area.area, level: "MEDIUM", text: "Air quality needs attention." });

    const flood = getFloodRisk(area.rainfall, area.drainage);
    if (flood.label === "HIGH") items.push({ area: area.area, level: "HIGH", text: "Elevated simulated flood risk." });
    return items;
  });

  function changeValue(field, value) {
    const numeric = Number(value);
    setAreas(current => updateEnvironmentArea(current, selected, { [field]: numeric }));
  }

  function resetData() {
    setAreas(initialEnvironment);
    setMessage("Demo environmental values restored.");
  }

  return <main style={css.page}>
    <div style={css.wrap}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 15, flexWrap: "wrap", alignItems: "center" }}>
        <div>
          <div style={{ color: "#2dd4bf", fontSize: 12, letterSpacing: 2, fontWeight: 800 }}>CITYSMART / PHASE 05</div>
          <h1 style={{ fontSize: "clamp(28px,4vw,42px)", margin: "10px 0" }}>Environmental Intelligence</h1>
          <p style={css.muted}>Air quality, climate indicators, flood-risk estimation and green-city analytics.</p>
        </div>
        <span style={{ background: "#49351b", color: "#fbbf24", padding: "7px 12px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>DEMO SIMULATION</span>
      </div>

      <div style={css.grid}>
        <Metric title="Average AQI" value={summary.averageAqi} detail={getAqiLabel(summary.averageAqi).label} />
        <Metric title="Average Temperature" value={`${summary.averageTemperature}°C`} detail="Demo area average" />
        <Metric title="Average Green Coverage" value={`${summary.averageTrees}%`} detail="Illustrative tree coverage" />
        <Metric title="High Pollution Alerts" value={summary.highPollution} detail="Areas with AQI above 150" />
        <Metric title="High Flood Risk Areas" value={summary.highFloodRisk} detail="Based on demo rainfall/drainage score" />
      </div>

      <section style={{ ...css.card, marginBottom: 20 }}>
        <h2>City Environmental Overview</h2>
        <p style={css.muted}>Select a district to inspect and adjust its illustrative environmental readings.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12, marginTop: 15 }}>
          {areas.map(area => {
            const aqi = getAqiLabel(area.aqi);
            const flood = getFloodRisk(area.rainfall, area.drainage);
            return <button key={area.id} onClick={() => setSelected(area.id)} style={{
              textAlign: "left", padding: 16, borderRadius: 12, cursor: "pointer",
              background: selected === area.id ? "#17354a" : "#091724",
              border: selected === area.id ? "1px solid #2dd4bf" : "1px solid #263c50",
              color: "#e5edf5"
            }}>
              <strong>{area.area}</strong>
              <div style={{ marginTop: 12, fontSize: 25, fontWeight: 800, color: aqi.color }}>{area.aqi} AQI</div>
              <small style={css.muted}>{aqi.label}</small>
              <div style={{ marginTop: 12, fontSize: 13 }}>Flood risk: <strong>{flood.label}</strong></div>
            </button>;
          })}
        </div>
      </section>

      <section style={{ ...css.card, marginBottom: 20 }}>
        <h2>District Environmental Details</h2>
        <h3 style={{ color: "#2dd4bf" }}>{selectedArea.area}</h3>
        <div style={css.grid}>
          <Metric title="AQI" value={selectedArea.aqi} detail={getAqiLabel(selectedArea.aqi).label} />
          <Metric title="PM2.5" value={`${selectedArea.pm25} µg/m³`} detail="Illustrative particulate reading" />
          <Metric title="PM10" value={`${selectedArea.pm10} µg/m³`} detail="Illustrative particulate reading" />
          <Metric title="CO₂" value={`${selectedArea.co2} ppm`} detail="Illustrative concentration" />
          <Metric title="Temperature" value={`${selectedArea.temperature}°C`} detail="Demo reading" />
          <Metric title="Humidity" value={`${selectedArea.humidity}%`} detail="Demo reading" />
          <Metric title="Rainfall" value={`${selectedArea.rainfall} mm`} detail="Demo rainfall input" />
          <Metric title="Wind Speed" value={`${selectedArea.wind} km/h`} detail="Demo reading" />
        </div>
        <h3>Flood Risk Assessment</h3>
        <p style={css.muted}>Estimated score: {getFloodRisk(selectedArea.rainfall, selectedArea.drainage).score}/100 · {getFloodRisk(selectedArea.rainfall, selectedArea.drainage).label}</p>
        <div style={{ height: 12, background: "#263c50", borderRadius: 20, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${getFloodRisk(selectedArea.rainfall, selectedArea.drainage).score}%`, background: "#38bdf8" }} />
        </div>
        <p style={css.muted}>This is a simple demonstration score, not a validated flood prediction.</p>
      </section>

      <section style={{ ...css.card, marginBottom: 20 }}>
        <h2>Environmental Scenario Simulator</h2>
        <p style={css.muted}>Change demo inputs and see the district indicators and alerts recalculate.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14 }}>
          {[
            ["aqi", "Air Quality Index", 0, 500],
            ["pm25", "PM2.5", 0, 500],
            ["pm10", "PM10", 0, 600],
            ["co2", "CO₂ ppm", 250, 2000],
            ["temperature", "Temperature °C", -10, 60],
            ["humidity", "Humidity %", 0, 100],
            ["rainfall", "Rainfall mm", 0, 300],
            ["wind", "Wind speed km/h", 0, 150],
            ["trees", "Tree coverage %", 0, 100],
            ["drainage", "Drainage capacity %", 0, 100]
          ].map(([field, label, min, max]) => (
            <label key={field} style={{ fontSize: 13, color: "#a9bbce" }}>
              {label}
              <input style={{ ...css.input, marginTop: 7 }} type="number" min={min} max={max}
                value={selectedArea[field]}
                onChange={e => changeValue(field, Math.max(min, Math.min(max, Number(e.target.value))))} />
            </label>
          ))}
        </div>
        <button style={{ ...css.button, marginTop: 16 }} onClick={resetData}>Reset demo readings</button>
        {message && <p style={{ color: "#2dd4bf" }}>{message}</p>}
      </section>

      <section style={{ ...css.card, marginBottom: 20 }}>
        <h2>Environmental Alerts</h2>
        {alerts.length === 0 ? <p style={css.muted}>No threshold alerts in the current demo readings.</p> :
          alerts.map((alert, index) => <div key={index} style={{ padding: 14, marginTop: 10, background: "#091724", borderRadius: 10, borderLeft: `4px solid ${alert.level === "HIGH" ? "#f87171" : "#facc15"}` }}>
            <strong>{alert.level} · {alert.area}</strong>
            <p style={css.muted}>{alert.text}</p>
          </div>)}
      </section>

      <section style={css.card}>
        <h2>Green City Analytics</h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["District", "Tree Coverage", "Rainfall", "Drainage", "Flood Risk"].map(x => <th key={x} style={css.cell}>{x}</th>)}</tr></thead>
            <tbody>{areas.map(area => <tr key={area.id}>
              <td style={css.cell}>{area.area}</td>
              <td style={css.cell}>{area.trees}%</td>
              <td style={css.cell}>{area.rainfall} mm</td>
              <td style={css.cell}>{area.drainage}%</td>
              <td style={css.cell}>{getFloodRisk(area.rainfall, area.drainage).label}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>

      <footer style={{ ...css.muted, padding: "25px 0", fontSize: 12 }}>
        CitySmart Phase 5 · Standalone demo module · Values are illustrative and reset on refresh. No live weather, AQI, flood sensors or external environmental APIs are connected.
      </footer>
    </div>
  </main>;
}
