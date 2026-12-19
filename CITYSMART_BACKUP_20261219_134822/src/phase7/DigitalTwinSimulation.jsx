import React, { useMemo, useState } from "react";
import {
  baseCity,
  scenarios,
  applyScenario,
  calculateCityStatus,
  compareCities
} from "./simulationEngine";

const css = {
  page: { minHeight: "100vh", background: "#080d18", color: "#e6edf8", padding: 26, boxSizing: "border-box", fontFamily: "Inter, Segoe UI, sans-serif" },
  wrap: { maxWidth: 1400, margin: "auto" },
  muted: { color: "#91a0b6" },
  card: { background: "#111a2a", border: "1px solid #29384e", borderRadius: 14, padding: 19 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(185px,1fr))", gap: 14, margin: "18px 0" },
  button: { background: "#2563eb", color: "white", border: 0, borderRadius: 9, padding: "11px 15px", cursor: "pointer", fontWeight: 700 },
  secondary: { background: "#29384e", color: "white", border: 0, borderRadius: 9, padding: "10px 14px", cursor: "pointer" },
  cell: { padding: 12, borderBottom: "1px solid #29384e", textAlign: "left", fontSize: 13 }
};

function Metric({ title, value, detail }) {
  return <div style={css.card}>
    <div style={css.muted}>{title}</div>
    <div style={{ fontSize: 29, fontWeight: 800, margin: "12px 0 5px" }}>{value}</div>
    <small style={css.muted}>{detail}</small>
  </div>;
}

function Delta({ label, value, suffix = "" }) {
  const good = label === "Speed" || label === "Road availability" || label === "City health";
  const positive = value > 0;
  const color = value === 0 ? "#91a0b6" : (positive === good ? "#4ade80" : "#f87171");
  return <div style={{ padding: 12, background: "#0a1424", borderRadius: 9 }}>
    <div style={css.muted}>{label}</div>
    <strong style={{ color, fontSize: 20 }}>{value > 0 ? "+" : ""}{value}{suffix}</strong>
  </div>;
}

export default function DigitalTwinSimulation() {
  const [city, setCity] = useState({ ...baseCity });
  const [baseline, setBaseline] = useState({ ...baseCity });
  const [history, setHistory] = useState([
    { id: 1, name: "Initial city state", city: { ...baseCity }, time: new Date().toLocaleTimeString() }
  ]);
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");

  const status = useMemo(() => calculateCityStatus(city), [city]);
  const comparison = useMemo(() => compareCities(baseline, city), [baseline, city]);

  function saveHistory(name, nextCity) {
    setHistory(current => [
      ...current,
      {
        id: Date.now(),
        name,
        city: { ...nextCity },
        time: new Date().toLocaleTimeString()
      }
    ]);
  }

  function runScenario(id) {
    const scenario = scenarios.find(item => item.id === id);
    const nextCity = applyScenario(city, id);
    setCity(nextCity);
    setSelected(id);
    saveHistory(scenario.name, nextCity);
    setMessage(`${scenario.name} simulation completed.`);
  }

  function resetSimulation() {
    const reset = { ...baseCity };
    setCity(reset);
    setBaseline(reset);
    setSelected("");
    saveHistory("Simulation reset", reset);
    setMessage("Simulation restored to baseline.");
  }

  function setNewBaseline() {
    setBaseline({ ...city });
    setMessage("Current city state saved as the new comparison baseline.");
  }

  function restoreSnapshot(snapshot) {
    setCity({ ...snapshot.city });
    setSelected("");
    setMessage(`Restored scenario: ${snapshot.name}`);
  }

  return <main style={css.page}>
    <div style={css.wrap}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 15, flexWrap: "wrap" }}>
        <div>
          <div style={{ color: "#a78bfa", fontWeight: 800, letterSpacing: 2, fontSize: 12 }}>CITYSMART / PHASE 07</div>
          <h1 style={{ fontSize: "clamp(28px,4vw,42px)", margin: "10px 0" }}>Advanced Digital Twin</h1>
          <p style={css.muted}>Explore city scenarios, simulate disruptions and compare outcomes.</p>
        </div>
        <span style={{ background: "#49351b", color: "#fbbf24", padding: "7px 12px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>SIMULATION MODE</span>
      </header>

      {message && <div style={{ ...css.card, marginTop: 15, borderColor: "#2563eb" }}>{message}</div>}

      <section style={css.grid}>
        <Metric title="City Health Score" value={`${status.score}/100`} detail={status.label} />
        <Metric title="Traffic Congestion" value={`${city.congestion}%`} detail="Simulated congestion indicator" />
        <Metric title="Average Speed" value={`${city.averageSpeed} km/h`} detail="Simulated average speed" />
        <Metric title="Road Availability" value={`${city.roadAvailability}%`} detail="Available road capacity indicator" />
        <Metric title="Flood Risk" value={status.flood.label} detail={`Risk score ${status.flood.score}/100`} />
        <Metric title="Rainfall" value={`${city.rainfall} mm`} detail="Scenario rainfall input" />
      </section>

      <section style={{ ...css.card, marginBottom: 18 }}>
        <h2>Scenario Control Center</h2>
        <p style={css.muted}>Choose a scenario to change the simulated city state.</p>
        <div style={css.grid}>
          {scenarios.map(scenario => <div key={scenario.id} style={{ ...css.card, background: "#0a1424" }}>
            <h3>{scenario.name}</h3>
            <p style={{ ...css.muted, minHeight: 45, fontSize: 13 }}>{scenario.description}</p>
            <button style={css.button} onClick={() => runScenario(scenario.id)}>Run simulation</button>
          </div>)}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button style={css.secondary} onClick={setNewBaseline}>Set current state as baseline</button>
          <button style={css.secondary} onClick={resetSimulation}>Reset to original state</button>
        </div>
      </section>

      <section style={{ ...css.card, marginBottom: 18 }}>
        <h2>Before vs After Analysis</h2>
        <p style={css.muted}>Comparison against the saved baseline state.</p>
        <div style={css.grid}>
          <Delta label="Congestion" value={comparison.congestion} suffix="%" />
          <Delta label="Speed" value={comparison.speed} suffix=" km/h" />
          <Delta label="Rainfall" value={comparison.rainfall} suffix=" mm" />
          <Delta label="Road availability" value={comparison.roadAvailability} suffix="%" />
          <Delta label="City health" value={comparison.health} />
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Metric", "Baseline", "Current", "Change"].map(x => <th key={x} style={css.cell}>{x}</th>)}</tr></thead>
            <tbody>
              {[
                ["Congestion", baseline.congestion + "%", city.congestion + "%", comparison.congestion],
                ["Average speed", baseline.averageSpeed + " km/h", city.averageSpeed + " km/h", comparison.speed],
                ["Rainfall", baseline.rainfall + " mm", city.rainfall + " mm", comparison.rainfall],
                ["Road availability", baseline.roadAvailability + "%", city.roadAvailability + "%", comparison.roadAvailability]
              ].map(row => <tr key={row[0]}>{row.map((v, i) => <td key={i} style={css.cell}>{i === 3 && v > 0 ? "+" : ""}{v}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ ...css.card, marginBottom: 18 }}>
        <h2>Scenario Timeline</h2>
        <p style={css.muted}>Restore any previous saved simulation state.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[...history].reverse().map(item => <div key={item.id} style={{ background: "#0a1424", padding: 13, borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <strong>{item.name}</strong>
              <div style={css.muted}>{item.time} · Congestion {item.city.congestion}% · Speed {item.city.averageSpeed} km/h</div>
            </div>
            <button style={css.secondary} onClick={() => restoreSnapshot(item)}>Restore state</button>
          </div>)}
        </div>
      </section>

      <section style={css.card}>
        <h2>Simulation Parameters</h2>
        <p style={css.muted}>Adjust selected city indicators manually to explore custom what-if conditions.</p>
        <div style={css.grid}>
          {[
            ["congestion", "Traffic congestion", 0, 100],
            ["averageSpeed", "Average speed", 0, 120],
            ["rainfall", "Rainfall (mm)", 0, 300],
            ["drainage", "Drainage capacity", 0, 100],
            ["roadAvailability", "Road availability", 0, 100],
            ["activeIncidents", "Active incidents", 0, 30]
          ].map(([key, label, min, max]) => <label key={key} style={{ color: "#aab9cc", fontSize: 13 }}>
            {label}
            <input type="range" min={min} max={max} value={city[key]}
              onChange={e => {
                const next = { ...city, [key]: Number(e.target.value) };
                setCity(next);
                setSelected("custom");
              }}
              style={{ width: "100%", marginTop: 12 }} />
            <strong>{city[key]}</strong>
          </label>)}
        </div>
        <button style={css.button} onClick={() => {
          saveHistory("Custom scenario", city);
          setMessage("Custom scenario saved to timeline.");
        }}>Save custom scenario</button>
      </section>

      <footer style={{ ...css.muted, padding: "25px 0", fontSize: 12 }}>
        CitySmart Phase 7 · Standalone what-if simulation prototype. Scenario calculations use illustrative values and simple formulas. Not connected to the original 3D traffic engine, live sensors, real emergency services or validated flood models. Timeline is stored in memory and resets on refresh.
      </footer>
    </div>
  </main>;
}
