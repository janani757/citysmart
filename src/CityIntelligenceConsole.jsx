import React, { useCallback, useEffect, useMemo, useState } from "react";
import SimulationImpactAnalysis from "./SimulationImpactAnalysis";

const API = (import.meta.env.VITE_API_BASE_URL || "https://citysmart.onrender.com").replace(/\/$/, "");
const BASE = `${API}/api/city-intelligence`;

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || `Request failed (${response.status})`);
  return data;
}

const moneyStyle = {
  panel: { position: "fixed", right: 20, bottom: 20, zIndex: 99999, fontFamily: "Inter, Arial, sans-serif", color: "#e8eef8" },
  launcher: { border: "1px solid #3c5879", background: "#10243b", color: "#fff", borderRadius: 30, padding: "13px 19px", cursor: "pointer", boxShadow: "0 8px 35px #0008", fontWeight: 700 },
  window: { width: "min(440px, calc(100vw - 28px))", height: "min(690px, calc(100vh - 100px))", background: "#0b1727", border: "1px solid #29415d", borderRadius: 17, boxShadow: "0 18px 65px #000a", overflow: "hidden", display: "flex", flexDirection: "column" },
  header: { padding: "15px 17px", background: "#10243b", borderBottom: "1px solid #29415d", display: "flex", justifyContent: "space-between", alignItems: "center" },
  tabs: { display: "flex", gap: 5, padding: 9, background: "#0d1d30", overflowX: "auto" },
  content: { padding: 14, overflowY: "auto", flex: 1 },
  tab: { padding: "8px 11px", borderRadius: 8, border: "1px solid #304761", background: "#12253b", color: "#c8d6e8", cursor: "pointer", whiteSpace: "nowrap", fontSize: 12 },
  activeTab: { background: "#176b78", borderColor: "#2ba6a9", color: "white" },
  card: { background: "#12243a", border: "1px solid #2a405b", borderRadius: 11, padding: 12, marginBottom: 10 },
  muted: { color: "#9aacc2", fontSize: 12 },
  value: { fontSize: 24, fontWeight: 800, marginTop: 4 },
  input: { width: "100%", boxSizing: "border-box", padding: 11, background: "#091524", color: "#fff", border: "1px solid #354d68", borderRadius: 8, outline: "none" },
  button: { padding: "10px 12px", borderRadius: 8, border: "1px solid #347e91", background: "#145c70", color: "#fff", cursor: "pointer", fontWeight: 700 },
  secondary: { padding: "9px 11px", borderRadius: 8, border: "1px solid #3a506a", background: "#1a2d43", color: "#e2eaf5", cursor: "pointer" },
  row: { display: "flex", gap: 8, alignItems: "center" },
};

function Metric({ label, value, sub }) {
  return <div style={{ ...moneyStyle.card, flex: 1, minWidth: 0 }}>
    <div style={moneyStyle.muted}>{label}</div>
    <div style={moneyStyle.value}>{value ?? "—"}</div>
    {sub && <div style={moneyStyle.muted}>{sub}</div>}
  </div>;
}

function Source({ value, live }) {
  return <span style={{ fontSize: 10, letterSpacing: ".06em", padding: "4px 7px", borderRadius: 20, background: live ? "#123d35" : "#49371b", color: live ? "#71e0b1" : "#f4c77c" }}>{value || (live ? "LIVE DATA" : "SAMPLE / SIMULATION")}</span>;
}

export default function CityIntelligenceConsole() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("parking");
  const [parking, setParking] = useState(null);
  const [assets, setAssets] = useState(null);
  const [environment, setEnvironment] = useState(null);
  const [location, setLocation] = useState("Coimbatore");
  const [traffic, setTraffic] = useState(null);
  const [scenario, setScenario] = useState("heavy_rain");
  const [simulation, setSimulation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState([
    { role: "assistant", content: "Vanakkam! I'm CitySmart AI. Ask me about parking, traffic, environment, infrastructure or city scenarios." }
  ]);

  const refreshParking = useCallback(async () => {
    const [p, a] = await Promise.all([
      apiRequest(`${BASE}/parking`),
      apiRequest(`${BASE}/infrastructure`),
    ]);
    setParking(p);
    setAssets(a);
  }, []);

  const refreshTraffic = useCallback(async () => {
    try {
      const t = await apiRequest(`${API}/api/traffic/flow`);
      setTraffic(t);
      return t;
    } catch {
      setTraffic(null);
      return null;
    }
  }, []);

  const refreshEnvironment = useCallback(async (place = location) => {
    const e = await apiRequest(`${BASE}/environment?location=${encodeURIComponent(place)}`);
    setEnvironment(e);
    return e;
  }, [location]);

  const refreshAll = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      await Promise.all([refreshParking(), refreshTraffic(), refreshEnvironment()]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, [refreshParking, refreshTraffic, refreshEnvironment]);

  useEffect(() => { refreshAll(); }, [refreshAll]);

  const weather = environment?.weather || {};
  const air = environment?.air_quality || {};
  const speed = Number(traffic?.currentSpeed ?? traffic?.current_speed ?? traffic?.flow?.currentSpeed ?? 30);
  const congestion = traffic?.currentSpeed && traffic?.freeFlowSpeed
    ? Math.max(0, Math.min(100, (1 - traffic.currentSpeed / traffic.freeFlowSpeed) * 100))
    : 30;
  const rainfall = Number(weather.rain ?? weather.precipitation ?? 0);

  const context = useMemo(() => ({
    parking: parking ? { source: parking.source, ...parking.summary } : null,
    infrastructure: assets ? { source: assets.source, ...assets.summary } : null,
    environment: environment ? {
      location: environment.location,
      source: environment.source_status || environment.source,
      weather: environment.weather,
      air_quality: environment.air_quality,
      availability: environment.availability,
    } : null,
    traffic: traffic || null,
    latest_simulation: simulation?.result || null,
  }), [parking, assets, environment, traffic, simulation]);

  async function searchLocation(e) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      await refreshEnvironment(location);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function runScenario() {
    setBusy(true);
    setError("");
    try {
      const t = await refreshTraffic();
      const liveSpeed = Number(t?.currentSpeed ?? t?.current_speed ?? 30);
      const free = Number(t?.freeFlowSpeed ?? t?.free_flow_speed ?? 0);
      const liveCongestion = free > 0 ? Math.max(0, Math.min(100, (1 - liveSpeed / free) * 100)) : 30;
      const e = environment || await refreshEnvironment(location);
      const rain = Number(e?.weather?.rain ?? e?.weather?.precipitation ?? 0);
      const params = new URLSearchParams({
        scenario,
        baseline_speed: String(liveSpeed),
        baseline_congestion: String(liveCongestion),
        rainfall_mm: String(rain),
      });
      const result = await apiRequest(`${BASE}/simulation/run?${params}`, { method: "POST" });
      setSimulation(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendMessage(e) {
    e?.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    const updated = [...chat, { role: "user", content: text }];
    setChat(updated);
    setQuestion("");
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest(`${BASE}/assistant`, {
        method: "POST",
        body: JSON.stringify({
          message: text,
          context,
          history: updated.slice(-8),
        }),
      });
      setChat([...updated, { role: "assistant", content: result.answer || "I couldn't generate a response." }]);
    } catch (err) {
      setChat([...updated, { role: "assistant", content: `AI unavailable: ${err.message}. Check GROQ_API_KEY and backend connection.` }]);
    } finally {
      setBusy(false);
    }
  }

  const tabs = [
    ["parking", "Parking"],
    ["environment", "Environment"],
    ["simulation", "Simulation"],
    ["assistant", "AI Assistant"],
  ];

  return <div style={moneyStyle.panel}>
    {!open ? (
      <button style={moneyStyle.launcher} onClick={() => setOpen(true)}>? CitySmart AI & Live Data</button>
    ) : (
      <div style={moneyStyle.window}>
        <div style={moneyStyle.header}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>? CitySmart Intelligence</div>
            <div style={moneyStyle.muted}>Live modules · Digital Twin assistant</div>
          </div>
          <button style={moneyStyle.secondary} onClick={() => setOpen(false)}>?</button>
        </div>

        <div style={moneyStyle.tabs}>
          {tabs.map(([id, label]) => <button key={id} style={{ ...moneyStyle.tab, ...(tab === id ? moneyStyle.activeTab : {}) }} onClick={() => setTab(id)}>{label}</button>)}
        </div>

        <div style={moneyStyle.content}>
          <div style={{ ...moneyStyle.row, justifyContent: "space-between", marginBottom: 10 }}>
            <span style={moneyStyle.muted}>{busy ? "Updating..." : "Connected module services"}</span>
            <button style={moneyStyle.secondary} onClick={refreshAll} disabled={busy}>? Refresh</button>
          </div>
          {error && <div style={{ ...moneyStyle.card, color: "#ffb4a9" }}>{error}</div>}

          {tab === "parking" && <>
            <div style={{ marginBottom: 10 }}><Source value={parking?.source || "CONNECTING"} live={parking?.is_live} /></div>
            <div style={moneyStyle.row}>
              <Metric label="Total capacity" value={parking?.summary?.total_capacity ?? "—"} />
              <Metric label="Available" value={parking?.summary?.available ?? "—"} />
            </div>
            <div style={moneyStyle.row}>
              <Metric label="Occupancy" value={parking ? `${parking.summary.occupancy_percent}%` : "—"} />
              <Metric label="EV available" value={parking?.summary?.ev_available ?? "—"} />
            </div>
            <div style={moneyStyle.card}>
              <strong>Parking locations</strong>
              {(parking?.parking_locations || []).map(x => <div key={x.id} style={{ padding: "9px 0", borderBottom: "1px solid #2b4058" }}>
                <div style={moneyStyle.row}><span style={{ flex: 1 }}>{x.name}</span><strong>{x.capacity - x.occupied} free</strong></div>
                <div style={moneyStyle.muted}>{x.occupied}/{x.capacity} occupied · EV {x.ev_available}/{x.ev_total} available</div>
              </div>)}
            </div>
            <div style={{ ...moneyStyle.card }}>
              <strong>Infrastructure assets</strong>
              <div style={moneyStyle.row}>
                <Metric label="Operational" value={assets?.summary?.operational ?? "—"} />
                <Metric label="Faults" value={assets?.summary?.fault ?? "—"} />
                <Metric label="Maintenance" value={assets?.summary?.maintenance ?? "—"} />
              </div>
              <Source value={assets?.source || "CONNECTING"} live={assets?.is_live} />
              {(assets?.assets || []).map(x => <div key={x.id} style={{ padding: "6px 0", fontSize: 12 }}>{x.name} — <b>{x.status}</b></div>)}
            </div>
            <div style={moneyStyle.muted}>{parking?.notice}</div>
          </>}

          {tab === "environment" && <>
            <form onSubmit={searchLocation} style={{ ...moneyStyle.row, marginBottom: 12 }}>
              <input style={moneyStyle.input} value={location} onChange={e => setLocation(e.target.value)} placeholder="Enter city or district" />
              <button style={moneyStyle.button} disabled={busy}>Search</button>
            </form>
            {environment?.location && <div style={{ marginBottom: 10 }}>
              <strong>{environment.location.name}, {environment.location.admin1}, {environment.location.country}</strong>
              <div style={{ marginTop: 6 }}><Source value={environment.source_status || environment.source} live={environment.is_live} /></div>
            </div>}
            <div style={moneyStyle.row}>
              <Metric label="Temperature" value={weather.temperature_2m != null ? `${weather.temperature_2m}°C` : "—"} />
              <Metric label="Humidity" value={weather.relative_humidity_2m != null ? `${weather.relative_humidity_2m}%` : "—"} />
            </div>
            <div style={moneyStyle.row}>
              <Metric label="European AQI" value={air.european_aqi ?? "Unavailable"} />
              <Metric label="US AQI" value={air.us_aqi ?? "Unavailable"} />
            </div>
            <div style={moneyStyle.row}>
              <Metric label="PM2.5" value={air.pm2_5 ?? "Unavailable"} />
              <Metric label="PM10" value={air.pm10 ?? "Unavailable"} />
            </div>
            <div style={moneyStyle.card}>
              <strong>Weather conditions</strong>
              <p style={moneyStyle.muted}>Rain: {weather.rain ?? weather.precipitation ?? "Unavailable"} mm · Wind: {weather.wind_speed_10m ?? "Unavailable"} km/h</p>
              <p style={moneyStyle.muted}>Weather and AQI are location-based model data, not street-level sensor readings. Flood risk and green coverage are not measured by this feed.</p>
            </div>
          </>}

          {tab === "simulation" && <>
            <div style={moneyStyle.card}>
              <div style={moneyStyle.muted}>Current baseline inputs</div>
              <div style={moneyStyle.row}>
                <Metric label="Traffic speed" value={`${Number.isFinite(speed) ? speed : 30} km/h`} sub={traffic ? "Traffic API" : "Fallback baseline"} />
                <Metric label="Rainfall" value={`${rainfall} mm`} sub={environment?.source_status || "Weather feed pending"} />
              </div>
              <div style={moneyStyle.muted}>Congestion baseline: {Math.round(congestion)}%</div>
            </div>
            <label style={{ display: "block", marginBottom: 7, fontSize: 12 }}>Choose scenario</label>
            <select style={moneyStyle.input} value={scenario} onChange={e => setScenario(e.target.value)}>
              <option value="road_closure">Road Closure</option>
              <option value="emergency_priority">Emergency Vehicle Priority</option>
              <option value="heavy_rain">Heavy Rainfall</option>
              <option value="traffic_surge">Traffic Surge</option>
            </select>
            <button style={{ ...moneyStyle.button, width: "100%", marginTop: 10 }} onClick={runScenario} disabled={busy}>? Run scenario</button>
            {simulation && <div style={{ ...moneyStyle.card, marginTop: 12 }}>
              <Source value="SIMULATION OUTPUT" live={false} />
              <h3 style={{ margin: "10px 0" }}>Before vs After</h3>
              {Object.entries({
                "Average speed": ["average_speed_kmh", " km/h"],
                "Congestion": ["congestion_percent", "%"],
                "Road availability": ["road_availability_percent", "%"],
                "Flood risk score": ["flood_risk_score", "/100"],
                "City health": ["city_health_score", "/100"],
              }).map(([label, [key, suffix]]) => <div key={key} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid #2b4058", fontSize: 12 }}>
                <span>{label}</span><b>{simulation.baseline[key] ?? "—"} ? {simulation.result[key]}{suffix}</b>
              </div>)}
              <SimulationImpactAnalysis simulation={simulation} />
              <p style={moneyStyle.muted}>{simulation.notice}</p>
            </div>}
          </>}

          {tab === "assistant" && <>
            <div style={{ ...moneyStyle.card, minHeight: 300, maxHeight: 420, overflowY: "auto" }}>
              {chat.map((m, i) => <div key={i} style={{ marginBottom: 12, textAlign: m.role === "user" ? "right" : "left" }}>
                <div style={{ display: "inline-block", maxWidth: "92%", padding: 10, borderRadius: 11, background: m.role === "user" ? "#145c70" : "#1b3048", fontSize: 13, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{m.content}</div>
              </div>)}
              {busy && <div style={moneyStyle.muted}>CitySmart AI is thinking...</div>}
            </div>
            <form onSubmit={sendMessage} style={{ ...moneyStyle.row, marginTop: 10 }}>
              <input style={moneyStyle.input} value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask CitySmart AI..." />
              <button style={moneyStyle.button} disabled={busy || !question.trim()}>Send</button>
            </form>
            <div style={{ ...moneyStyle.muted, marginTop: 8 }}>AI answers use available dashboard context. Sample and simulated readings are identified as such.</div>
          </>}
        </div>
      </div>
    )}
  </div>;
}

