import React from "react";
import useStore from "../store/useStore";

const colors = {
  LOW: "#22c55e",
  MODERATE: "#eab308",
  HIGH: "#f97316",
  CRITICAL: "#ef4444"
};

function Metric({ title, value, detail }) {
  return (
    <div style={{ background:"#1e293b", padding:18, borderRadius:12 }}>
      <div style={{ color:"#94a3b8", fontSize:12 }}>{title}</div>
      <div style={{ fontSize:27, fontWeight:800, marginTop:8 }}>{value}</div>
      <small style={{ color:"#94a3b8" }}>{detail}</small>
    </div>
  );
}

export default function TrafficIntelligence() {
  const traffic = useStore(s => s.trafficData);
  const status = useStore(s => s.realtimeStatus);
  const history = useStore(s => s.speedHistory);

  const currentSpeed = Number(traffic?.currentSpeed);
  const freeFlowSpeed = Number(traffic?.freeFlowSpeed);

  const validSpeed =
    Number.isFinite(currentSpeed) &&
    Number.isFinite(freeFlowSpeed) &&
    freeFlowSpeed > 0;

  const congestion = validSpeed
    ? Math.max(0, Math.min(100, Math.round(
        (1 - currentSpeed / freeFlowSpeed) * 100
      )))
    : null;

  const severity = congestion === null
    ? "UNAVAILABLE"
    : congestion >= 80 ? "CRITICAL"
    : congestion >= 60 ? "HIGH"
    : congestion >= 35 ? "MODERATE"
    : "LOW";

  const source = status?.traffic || "idle";
  const live = source === "live";

  return (
    <main style={{
      minHeight:"100vh",
      background:"#101827",
      color:"#f8fafc",
      padding:24,
      borderRadius:16,
      fontFamily:"Arial,sans-serif",
      boxSizing:"border-box"
    }}>
      <header style={{
        display:"flex",
        justifyContent:"space-between",
        alignItems:"center",
        flexWrap:"wrap",
        gap:12
      }}>
        <div>
          <h1 style={{margin:"0 0 6px"}}>Traffic Intelligence</h1>
          <p style={{color:"#94a3b8",margin:0}}>
            TomTom Flow Segment · Connaught Place, New Delhi
          </p>
        </div>

        <span style={{
          background:live ? "#123d2b" : "#422006",
          color:live ? "#86efac" : "#fbbf24",
          padding:"8px 13px",
          borderRadius:20,
          fontSize:12,
          fontWeight:800
        }}>
          {live ? "LIVE TOMTOM DATA" : source.toUpperCase() + " DATA"}
        </span>
      </header>

      <section style={{
        display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",
        gap:13,
        marginTop:24
      }}>
        <Metric
          title="Current speed"
          value={validSpeed ? `${currentSpeed} km/h` : "N/A"}
          detail="TomTom flow segment"
        />
        <Metric
          title="Free-flow speed"
          value={validSpeed ? `${freeFlowSpeed} km/h` : "N/A"}
          detail="TomTom reference speed"
        />
        <Metric
          title="Congestion indicator"
          value={congestion === null ? "N/A" : `${congestion}%`}
          detail="Derived from speed ratio"
        />
        <Metric
          title="Traffic severity"
          value={severity}
          detail="Derived classification"
        />
        <Metric
          title="Travel time"
          value={traffic?.currentTravelTime != null
            ? `${Math.round(traffic.currentTravelTime)} sec`
            : "N/A"}
          detail="Current segment travel time"
        />
        <Metric
          title="Data confidence"
          value={traffic?.confidence != null
            ? `${Math.round(traffic.confidence * 100)}%`
            : "N/A"}
          detail="TomTom confidence value"
        />
      </section>

      <section style={{
        background:"#1e293b",
        padding:20,
        borderRadius:12,
        marginTop:22
      }}>
        <h2 style={{marginTop:0}}>Live Road Segment Analysis</h2>

        {congestion === null ? (
          <p style={{color:"#fbbf24"}}>
            Waiting for valid traffic data. Check the backend connection.
          </p>
        ) : (
          <>
            <div style={{
              display:"flex",
              justifyContent:"space-between",
              gap:12,
              flexWrap:"wrap"
            }}>
              <strong>Connaught Place traffic segment</strong>
              <strong style={{color:colors[severity]}}>
                {severity} · {congestion}%
              </strong>
            </div>

            <div style={{
              height:12,
              background:"#334155",
              borderRadius:20,
              marginTop:15,
              overflow:"hidden"
            }}>
              <div style={{
                width:`${congestion}%`,
                height:"100%",
                background:colors[severity],
                borderRadius:20
              }} />
            </div>

            <p style={{color:"#94a3b8",fontSize:13,lineHeight:1.6}}>
              Congestion indicator is calculated as
              (1 - current speed / free-flow speed) × 100.
              It is a derived indicator, not a separate TomTom congestion field.
            </p>
          </>
        )}
      </section>

      <section style={{
        background:"#1e293b",
        padding:20,
        borderRadius:12,
        marginTop:18
      }}>
        <h2 style={{marginTop:0}}>Road Conditions</h2>

        <div style={{display:"grid",gap:12}}>
          <Info label="Road closure" value={
            traffic?.roadClosure === true ? "Detected" :
            traffic?.roadClosure === false ? "Not reported" : "Unknown"
          } />
          <Info label="Traffic feed" value={source} />
          <Info label="Weather feed" value={status?.weather || "unknown"} />
          <Info label="Last update" value={
            status?.updatedAt
              ? new Date(status.updatedAt).toLocaleString()
              : "Waiting for update"
          } />
          <Info label="Feed status" value={status?.message || "Waiting for feed"} />
        </div>
      </section>

      <section style={{
        background:"#1e293b",
        padding:20,
        borderRadius:12,
        marginTop:18
      }}>
        <h2 style={{marginTop:0}}>Traffic History</h2>
        <p style={{color:"#94a3b8",fontSize:13}}>
          Actual observations recorded by the original digital twin feed.
          No sample observations or invented forecasts are displayed.
        </p>
        <Metric
          title="Recorded observations"
          value={Array.isArray(history) ? history.length : 0}
          detail="Available in the original traffic store"
        />
      </section>

      <footer style={{
        color:"#94a3b8",
        fontSize:12,
        marginTop:22,
        lineHeight:1.6
      }}>
        Source: TomTom Flow Segment API through the CitySmart backend.
        This endpoint currently represents one traffic segment, not the
        entire Connaught Place road network. Route recommendations and
        multi-road forecasts are not claimed without routing/history data.
      </footer>
    </main>
  );
}

function Info({label,value}) {
  return (
    <div style={{
      display:"flex",
      justifyContent:"space-between",
      gap:12,
      borderBottom:"1px solid #334155",
      padding:"10px 0",
      flexWrap:"wrap"
    }}>
      <span style={{color:"#94a3b8"}}>{label}</span>
      <strong>{String(value)}</strong>
    </div>
  );
}