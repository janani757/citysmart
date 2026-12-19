import React, { useMemo, useState } from "react";
import {
  predictTraffic,
  classifyCongestion,
  buildTrafficAnalytics,
  recommendRoutes
} from "./trafficEngine";

const sampleRoads = [
  { name: "Road A", congestion: 42, speed: 35 },
  { name: "Road B", congestion: 76, speed: 18 },
  { name: "Road C", congestion: 24, speed: 48 },
  { name: "Road D", congestion: 88, speed: 10 }
];

const sampleRoutes = [
  { name: "Route A", duration: 22, congestion: 75 },
  { name: "Route B", duration: 18, congestion: 35 },
  { name: "Route C", duration: 27, congestion: 20 }
];

const colors = {
  LOW: "#22c55e",
  MODERATE: "#eab308",
  HIGH: "#f97316",
  CRITICAL: "#ef4444"
};

export default function TrafficIntelligence() {
  const [history, setHistory] = useState([35, 40, 45, 43, 51, 55, 61]);
  const [input, setInput] = useState("65");

  const prediction = useMemo(() => predictTraffic(history), [history]);
  const analytics = buildTrafficAnalytics(sampleRoads);
  const routes = recommendRoutes(sampleRoutes);

  const addObservation = () => {
    const value = Number(input);
    if (!Number.isFinite(value) || value < 0 || value > 100) return;
    setHistory(old => [...old.slice(-29), value]);
  };

  return (
    <section style={{
      background: "#101827",
      color: "#f8fafc",
      padding: 24,
      borderRadius: 16,
      fontFamily: "Arial, sans-serif",
      width: "100%",
      boxSizing: "border-box"
    }}>
      <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
        <div>
          <h2 style={{margin:"0 0 6px"}}>AI Traffic Intelligence</h2>
          <p style={{color:"#94a3b8",margin:0}}>CitySmart · Phase 2</p>
        </div>
        <span style={{
          padding:"7px 12px",
          borderRadius:20,
          background:"#422006",
          color:"#fbbf24",
          fontSize:12
        }}>TREND-BASED FORECAST</span>
      </div>

      <div style={{
        display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",
        gap:12,
        marginTop:22
      }}>
        <Metric title="Average congestion" value={`${analytics.averageCongestion}%`} />
        <Metric title="Critical roads" value={analytics.criticalRoads} />
        <Metric title="High traffic roads" value={analytics.highTrafficRoads} />
        <Metric title="Observations" value={history.length} />
      </div>

      <h3 style={{marginTop:28}}>Traffic Prediction</h3>
      <p style={{color:"#94a3b8",fontSize:13}}>
        Based on recorded congestion observations. Not a trained ML model or live traffic feed.
      </p>

      <div style={{
        display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",
        gap:12
      }}>
        {prediction.predictions.map(item => (
          <div key={item.minutes} style={{
            background:"#1e293b",
            padding:18,
            borderRadius:12
          }}>
            <div style={{color:"#94a3b8"}}>{item.minutes}-minute forecast</div>
            <div style={{fontSize:32,fontWeight:700,margin:"8px 0"}}>
              {item.congestion}%
            </div>
            <strong style={{color:colors[item.severity]}}>{item.severity}</strong>
          </div>
        ))}
      </div>

      <h3 style={{marginTop:28}}>Road Congestion Analysis</h3>
      <div style={{display:"grid",gap:12}}>
        {sampleRoads.map(road => {
          const severity = classifyCongestion(road.congestion);
          return (
            <div key={road.name} style={{background:"#1e293b",padding:14,borderRadius:10}}>
              <div style={{display:"flex",justifyContent:"space-between",gap:10}}>
                <strong>{road.name}</strong>
                <span style={{color:colors[severity]}}>{severity} · {road.congestion}%</span>
              </div>
              <div style={{height:8,background:"#334155",borderRadius:8,marginTop:10}}>
                <div style={{
                  height:"100%",
                  width:`${road.congestion}%`,
                  background:colors[severity],
                  borderRadius:8
                }}/>
              </div>
              <small style={{color:"#94a3b8"}}>Illustrative sample · {road.speed} km/h</small>
            </div>
          );
        })}
      </div>

      <h3 style={{marginTop:28}}>Alternative Route Suggestions</h3>
      <div style={{display:"grid",gap:8}}>
        {routes.map(route => (
          <div key={route.name} style={{
            background:"#1e293b",
            padding:14,
            borderRadius:10,
            display:"flex",
            justifyContent:"space-between",
            flexWrap:"wrap",
            gap:8
          }}>
            <strong>{route.name}</strong>
            <span>{route.duration} min · {route.congestion}% congestion</span>
          </div>
        ))}
      </div>
      <p style={{fontSize:12,color:"#94a3b8"}}>
        Illustrative routes only. Actual road routes require map and routing integration.
      </p>

      <h3 style={{marginTop:28}}>Add Traffic Observation</h3>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        <input
          type="number"
          min="0"
          max="100"
          value={input}
          onChange={e=>setInput(e.target.value)}
          style={{
            padding:12,
            borderRadius:8,
            border:"1px solid #475569",
            background:"#1e293b",
            color:"white",
            width:130
          }}
        />
        <button onClick={addObservation} style={{
          background:"#2563eb",
          color:"white",
          border:0,
          padding:"12px 18px",
          borderRadius:8,
          cursor:"pointer"
        }}>Record observation</button>
      </div>
    </section>
  );
}

function Metric({title,value}) {
  return (
    <div style={{background:"#1e293b",padding:16,borderRadius:12}}>
      <div style={{fontSize:12,color:"#94a3b8"}}>{title}</div>
      <div style={{fontSize:26,fontWeight:700,marginTop:8}}>{value}</div>
    </div>
  );
}
