import React, { useMemo, useState } from "react";
import useStore from "../store/useStore";
import {
  initialParkingLots,
  initialAssets,
  getParkingSummary,
  reserveParking,
  cancelParking,
  updateAssetStatus,
  addMaintenanceReport
} from "./infrastructureEngine";

const styles = {
  page: { minHeight: "100vh", background: "#080d18", color: "#e7edf8", fontFamily: "Inter, Segoe UI, sans-serif", padding: "28px", boxSizing: "border-box" },
  container: { maxWidth: "1400px", margin: "auto" },
  muted: { color: "#8492a9" },
  card: { background: "#111a2a", border: "1px solid #26354b", borderRadius: "14px", padding: "20px" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: "14px", margin: "20px 0" },
  button: { background: "#2563eb", color: "white", border: 0, borderRadius: "8px", padding: "10px 14px", cursor: "pointer", fontWeight: 700 },
  input: { background: "#0b1322", color: "#e7edf8", border: "1px solid #34445c", borderRadius: "8px", padding: "11px", width: "100%", boxSizing: "border-box" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: "650px" },
  cell: { padding: "13px 10px", borderBottom: "1px solid #26354b", textAlign: "left", fontSize: "13px" },
  badge: { display: "inline-block", padding: "5px 9px", borderRadius: "20px", background: "#1d3550", fontSize: "11px", fontWeight: 700 }
};

function Metric({ label, value, detail }) {
  return <div style={styles.card}>
    <div style={styles.muted}>{label}</div>
    <div style={{ fontSize: "30px", fontWeight: 800, margin: "12px 0 5px" }}>{value}</div>
    <small style={styles.muted}>{detail}</small>
  </div>;
}

export default function InfrastructureDashboard() {
  const lots = useStore(s => s.parkingLots);
  const setLots = useStore(s => s.setParkingLots);
  const assets = useStore(s => s.infrastructureAssets);
  const setAssets = useStore(s => s.setInfrastructureAssets);
  const [filter, setFilter] = useState("ALL");
  const [area, setArea] = useState("ALL");
  const [report, setReport] = useState({ name: "", category: "STREETLIGHT", area: "Central District", priority: "MEDIUM" });
  const [message, setMessage] = useState("");

  const summary = useMemo(() => getParkingSummary(lots), [lots]);

  const visibleLots = lots.filter(lot =>
    (filter === "ALL" || lot.type === filter) &&
    (area === "ALL" || lot.area === area)
  );

  const operational = assets.filter(a => a.status === "OPERATIONAL").length;
  const faults = assets.filter(a => a.status === "FAULT").length;
  const maintenance = assets.filter(a => a.status === "MAINTENANCE").length;

  function notify(text) {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 3000);
  }

  function handleReserve(lot) {
    if (lot.occupied >= lot.capacity) return notify("No parking slots available.");
    setLots(current => reserveParking(current, lot.id));
    notify(`Demo reservation created at ${lot.name}.`);
  }

  function handleCancel(lot) {
    if (lot.occupied <= 0) return;
    setLots(current => cancelParking(current, lot.id));
    notify(`One demo parking slot released at ${lot.name}.`);
  }

  function submitReport(event) {
    event.preventDefault();
    if (!report.name.trim()) return notify("Enter an infrastructure issue name.");
    setAssets(current => addMaintenanceReport(current, report));
    setReport({ name: "", category: "STREETLIGHT", area: "Central District", priority: "MEDIUM" });
    notify("Demo maintenance issue added.");
  }

  return <main style={styles.page}>
    <div style={styles.container}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 15 }}>
        <div>
          <div style={{ color: "#60a5fa", fontWeight: 800, letterSpacing: 2, fontSize: 12 }}>CITYSMART / PHASE 04</div>
          <h1 style={{ fontSize: "clamp(28px,4vw,42px)", margin: "10px 0" }}>Smart Parking & Infrastructure</h1>
          <p style={styles.muted}>City asset visibility, parking availability and maintenance operations.</p>
        </div>
        <span style={{ ...styles.badge, background: "#49351b", color: "#fbbf24" }}>DEMO SIMULATION</span>
      </div>

      {message && <div style={{ ...styles.card, marginTop: 15, borderColor: "#2563eb" }}>{message}</div>}

      <div style={styles.grid}>
        <Metric label="Total Parking Capacity" value={summary.capacity} detail="Across demo parking locations" />
        <Metric label="Available Parking" value={summary.available} detail={`${summary.occupancy}% occupancy`} />
        <Metric label="EV Charging Available" value={summary.evAvailable} detail={`${summary.evTotal} demo charging points`} />
        <Metric label="Operational Assets" value={operational} detail={`${assets.length} tracked demo assets`} />
        <Metric label="Fault Alerts" value={faults} detail="Assets requiring attention" />
        <Metric label="Under Maintenance" value={maintenance} detail="Maintenance status" />
      </div>

      <section style={{ ...styles.card, marginBottom: 20 }}>
        <h2>Parking Occupancy Overview</h2>
        <div style={{ height: 13, background: "#25344b", borderRadius: 20, overflow: "hidden", margin: "15px 0" }}>
          <div style={{ height: "100%", width: `${summary.occupancy}%`, background: "#38bdf8", borderRadius: 20 }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", ...styles.muted, fontSize: 13 }}>
          <span>{summary.occupied} occupied</span><span>{summary.available} available</span>
        </div>
      </section>

      <section style={{ ...styles.card, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <h2>Smart Parking Locations</h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select style={styles.input} value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="ALL">All parking types</option>
              <option value="PUBLIC">Public</option>
              <option value="PRIVATE">Private</option>
            </select>
            <select style={styles.input} value={area} onChange={e => setArea(e.target.value)}>
              <option value="ALL">All areas</option>
              {[...new Set(lots.map(l => l.area))].map(a => <option key={a}>{a}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(245px,1fr))", gap: 14, marginTop: 16 }}>
          {visibleLots.map(lot => {
            const available = lot.capacity - lot.occupied;
            return <div key={lot.id} style={{ background: "#0b1322", padding: 16, borderRadius: 12, border: "1px solid #26354b" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <strong>{lot.name}</strong><span style={styles.badge}>{lot.type}</span>
              </div>
              <p style={styles.muted}>{lot.area} · {lot.id}</p>
              <div style={{ fontSize: 27, fontWeight: 800, color: available ? "#4ade80" : "#f87171" }}>{available} <small style={styles.muted}>available</small></div>
              <p style={styles.muted}>{lot.occupied} occupied / {lot.capacity} total</p>
              <div style={{ height: 8, background: "#26354b", borderRadius: 20, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${lot.occupied / lot.capacity * 100}%`, background: "#38bdf8" }} />
              </div>
              <p style={{ fontSize: 13 }}>EV charging: {lot.ev - lot.evOccupied} / {lot.ev} available</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button style={styles.button} disabled={!available} onClick={() => handleReserve(lot)}>Reserve demo slot</button>
                <button style={{ ...styles.button, background: "#334155" }} disabled={!lot.occupied} onClick={() => handleCancel(lot)}>Release slot</button>
              </div>
            </div>;
          })}
        </div>
        {!visibleLots.length && <p style={styles.muted}>No parking locations match this filter.</p>}
      </section>

      <section style={{ ...styles.card, marginBottom: 20 }}>
        <h2>Infrastructure Asset Monitoring</h2>
        <p style={styles.muted}>Track streetlights, roads and traffic signals in the demo city.</p>
        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead><tr>{["Asset", "Category", "Area", "Priority", "Status", "Update"].map(h => <th key={h} style={styles.cell}>{h}</th>)}</tr></thead>
            <tbody>
              {assets.map(asset => <tr key={asset.id}>
                <td style={styles.cell}><strong>{asset.name}</strong><br /><small style={styles.muted}>{asset.id}</small></td>
                <td style={styles.cell}>{asset.category}</td>
                <td style={styles.cell}>{asset.area}</td>
                <td style={styles.cell}>{asset.priority}</td>
                <td style={styles.cell}><span style={styles.badge}>{asset.status}</span></td>
                <td style={styles.cell}>
                  <select style={styles.input} value={asset.status} onChange={e => setAssets(current => updateAssetStatus(current, asset.id, e.target.value))}>
                    <option>OPERATIONAL</option><option>FAULT</option><option>MAINTENANCE</option>
                  </select>
                </td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section style={styles.card}>
        <h2>Report Infrastructure Issue</h2>
        <p style={styles.muted}>Create a demo maintenance report and add it to the asset list.</p>
        <form onSubmit={submitReport} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
          <input style={styles.input} placeholder="Issue / asset name" value={report.name} onChange={e => setReport({ ...report, name: e.target.value })} required />
          <select style={styles.input} value={report.category} onChange={e => setReport({ ...report, category: e.target.value })}>
            <option>STREETLIGHT</option><option>TRAFFIC SIGNAL</option><option>ROAD</option><option>EV CHARGER</option>
          </select>
          <select style={styles.input} value={report.area} onChange={e => setReport({ ...report, area: e.target.value })}>
            <option>Central District</option><option>Market District</option><option>North District</option><option>Green District</option><option>Business District</option>
          </select>
          <select style={styles.input} value={report.priority} onChange={e => setReport({ ...report, priority: e.target.value })}>
            <option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option>
          </select>
          <button style={styles.button} type="submit">Submit maintenance report</button>
        </form>
      </section>

      <footer style={{ ...styles.muted, padding: "25px 0", fontSize: 12 }}>
        CitySmart Phase 4 · Standalone demo module · Changes are in-memory and reset on refresh. Not connected to physical parking sensors, EV chargers or city infrastructure.
      </footer>
    </div>
  </main>;
}
