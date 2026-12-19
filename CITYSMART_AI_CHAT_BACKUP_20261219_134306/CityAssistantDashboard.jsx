import React, { useMemo, useState } from "react";
import useStore from "../store/useStore";

const API = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const styles = {
  page: {
    minHeight:"100vh",
    background:"#080d18",
    color:"#e6edf8",
    fontFamily:"Inter, Segoe UI, sans-serif",
    padding:26,
    boxSizing:"border-box"
  },
  wrap:{maxWidth:1400,margin:"auto"},
  muted:{color:"#91a0b6"},
  card:{
    background:"#111a2a",
    border:"1px solid #29384e",
    borderRadius:14,
    padding:19
  },
  grid:{
    display:"grid",
    gridTemplateColumns:"repeat(auto-fit,minmax(185px,1fr))",
    gap:14,
    margin:"20px 0"
  },
  button:{
    background:"#2563eb",
    color:"white",
    border:0,
    borderRadius:9,
    padding:"11px 15px",
    cursor:"pointer",
    fontWeight:700
  },
  input:{
    background:"#0a1424",
    color:"#e6edf8",
    border:"1px solid #34445d",
    borderRadius:9,
    padding:12,
    width:"100%",
    boxSizing:"border-box"
  }
};

const prompts = [
  "Analyse the current traffic conditions",
  "Explain the current weather data",
  "What does the traffic confidence mean?",
  "What information is currently unavailable?",
  "Give recommendations based on the available live data"
];

function Metric({title,value,detail}) {
  return (
    <div style={styles.card}>
      <div style={styles.muted}>{title}</div>
      <div style={{fontSize:27,fontWeight:800,margin:"12px 0 5px"}}>
        {value}
      </div>
      <small style={styles.muted}>{detail}</small>
    </div>
  );
}

export default function CityAssistantDashboard() {
  const [question,setQuestion] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [model,setModel] = useState("");
  const [messages,setMessages] = useState([
    {
      role:"assistant",
      text:"Hello! I am CitySmart AI. I can analyse the live traffic and weather information currently available to this application. I will identify missing data instead of inventing values."
    }
  ]);

  const traffic = useStore(s => s.trafficData);
  const weather = useStore(s => s.weatherData);
  const incidents = useStore(s => s.incidents);
  const status = useStore(s => s.realtimeStatus);

  const currentSpeed = Number(traffic?.currentSpeed);
  const freeFlowSpeed = Number(traffic?.freeFlowSpeed);

  const congestion = Number.isFinite(currentSpeed) &&
    Number.isFinite(freeFlowSpeed) && freeFlowSpeed > 0
      ? Math.round(Math.max(0,Math.min(100,
          (1-currentSpeed/freeFlowSpeed)*100
        )))
      : null;

  const cityContext = useMemo(() => ({
    location:"Connaught Place, New Delhi",
    traffic:{
      source:status?.traffic || "unknown",
      currentSpeed:traffic?.currentSpeed ?? null,
      freeFlowSpeed:traffic?.freeFlowSpeed ?? null,
      derivedCongestionPercent:congestion,
      currentTravelTime:traffic?.currentTravelTime ?? null,
      freeFlowTravelTime:traffic?.freeFlowTravelTime ?? null,
      confidence:traffic?.confidence ?? null,
      roadClosure:traffic?.roadClosure ?? null
    },
    weather:{
      source:weather?.source || status?.weather || "unknown",
      temperatureC:weather?.temperatureC ?? null,
      humidityPct:weather?.humidityPct ?? null,
      precipitationMm:weather?.precipitationMm ?? null,
      rainMm:weather?.rainMm ?? null,
      windKph:weather?.windKph ?? null,
      label:weather?.label ?? null
    },
    derivedTrafficIncidents:Array.isArray(incidents)
      ? incidents.map(item => ({
          type:item.type,
          severity:item.severity,
          title:item.title,
          location:item.location
        }))
      : [],
    unavailableModules:[
      "Emergency incident database",
      "Parking inventory",
      "Infrastructure asset inventory",
      "Environmental sensor network",
      "Validated city-wide traffic routing"
    ],
    feedStatus:status || {}
  }),[traffic,weather,incidents,status,congestion]);

  async function sendMessage(value=question) {
    const clean = value.trim();
    if (!clean || busy) return;

    setQuestion("");
    setError("");

    const previous = messages
      .filter(item => item.role === "user" || item.role === "assistant")
      .slice(-10)
      .map(item => ({
        role:item.role,
        content:item.text
      }));

    setMessages(old => [...old,{role:"user",text:clean}]);
    setBusy(true);

    try {
      const response = await fetch(`${API}/api/assistant/chat`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          message:clean,
          history:previous,
          city_context:cityContext
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || `Assistant API failed (${response.status})`);
      }

      if (!data.answer) {
        throw new Error("The AI service returned an empty answer.");
      }

      setModel(data.model || "Groq");
      setMessages(old => [...old,{
        role:"assistant",
        text:data.answer
      }]);
    } catch (err) {
      setError(err.message || "Unable to contact CitySmart AI backend.");
      setMessages(old => [...old,{
        role:"assistant",
        text:"I could not reach the AI backend. Please check that the CitySmart API is running and the Groq key is configured on the backend."
      }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={styles.page}>
      <div style={styles.wrap}>
        <header style={{
          display:"flex",
          justifyContent:"space-between",
          alignItems:"center",
          flexWrap:"wrap",
          gap:15
        }}>
          <div>
            <div style={{
              color:"#60a5fa",
              fontSize:12,
              fontWeight:800,
              letterSpacing:2
            }}>CITYSMART / PHASE 06</div>
            <h1 style={{fontSize:"clamp(28px,4vw,42px)",margin:"10px 0"}}>
              AI City Command Center
            </h1>
            <p style={styles.muted}>
              Groq AI · Live application context · Evidence-aware answers
            </p>
          </div>

          <span style={{
            background:"#123d2b",
            color:"#86efac",
            padding:"8px 13px",
            borderRadius:20,
            fontSize:11,
            fontWeight:800
          }}>
            GROQ BACKEND CONNECTED
          </span>
        </header>

        <section style={styles.grid}>
          <Metric
            title="Current speed"
            value={traffic?.currentSpeed != null
              ? `${traffic.currentSpeed} km/h` : "N/A"}
            detail={`Traffic source: ${status?.traffic || "unknown"}`}
          />
          <Metric
            title="Derived congestion"
            value={congestion == null ? "N/A" : `${congestion}%`}
            detail="Calculated from speed ratio"
          />
          <Metric
            title="Temperature"
            value={weather?.temperatureC != null
              ? `${weather.temperatureC}°C` : "N/A"}
            detail={`Weather source: ${weather?.source || "unknown"}`}
          />
          <Metric
            title="Derived feed alerts"
            value={Array.isArray(incidents) ? incidents.length : 0}
            detail="From current traffic/weather feed"
          />
        </section>

        <section style={{
          display:"grid",
          gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,350px),1fr))",
          gap:18
        }}>
          <div style={styles.card}>
            <h2 style={{marginTop:0}}>CitySmart AI Assistant</h2>
            <p style={styles.muted}>
              Ask questions about the live data available to the application.
            </p>

            <div style={{
              height:370,
              overflowY:"auto",
              background:"#091321",
              borderRadius:10,
              padding:12,
              display:"flex",
              flexDirection:"column",
              gap:12
            }}>
              {messages.map((msg,index) => (
                <div key={index} style={{
                  alignSelf:msg.role==="user" ? "flex-end" : "flex-start",
                  maxWidth:"90%",
                  padding:12,
                  borderRadius:12,
                  background:msg.role==="user" ? "#164e8a" : "#1b2a3c",
                  whiteSpace:"pre-wrap",
                  lineHeight:1.5,
                  fontSize:14
                }}>
                  <small style={{
                    display:"block",
                    opacity:0.7,
                    marginBottom:5
                  }}>
                    {msg.role==="user" ? "YOU" : "GROQ CITYSMART AI"}
                  </small>
                  {msg.text}
                </div>
              ))}
              {busy && (
                <div style={{color:"#93c5fd",fontSize:13}}>
                  CitySmart AI is analysing the current context...
                </div>
              )}
            </div>

            {error && (
              <div style={{
                color:"#fca5a5",
                background:"#451a1a",
                padding:10,
                borderRadius:8,
                marginTop:10
              }}>
                {error}
              </div>
            )}

            <form onSubmit={e=>{
              e.preventDefault();
              sendMessage();
            }} style={{display:"flex",gap:8,marginTop:12}}>
              <input
                style={styles.input}
                value={question}
                onChange={e=>setQuestion(e.target.value)}
                placeholder="Ask CitySmart AI..."
                disabled={busy}
              />
              <button
                style={{...styles.button,opacity:busy?0.6:1}}
                type="submit"
                disabled={busy || !question.trim()}
              >
                {busy ? "..." : "Send"}
              </button>
            </form>

            <h3>Quick Questions</h3>
            <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
              {prompts.map(prompt => (
                <button
                  key={prompt}
                  disabled={busy}
                  onClick={()=>sendMessage(prompt)}
                  style={{
                    ...styles.button,
                    background:"#25364c",
                    fontSize:12
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:18}}>
            <section style={styles.card}>
              <h2 style={{marginTop:0}}>Connected Data Context</h2>
              {[
                ["Traffic feed",status?.traffic || "unknown"],
                ["Weather feed",weather?.source || status?.weather || "unknown"],
                ["TomTom current speed",traffic?.currentSpeed ?? "Unavailable"],
                ["TomTom free-flow speed",traffic?.freeFlowSpeed ?? "Unavailable"],
                ["Weather temperature",weather?.temperatureC ?? "Unavailable"],
                ["Derived feed alerts",Array.isArray(incidents) ? incidents.length : 0],
                ["AI model",model || "Configured on backend"]
              ].map(([label,value])=>(
                <div key={label} style={{
                  padding:"11px 0",
                  borderBottom:"1px solid #29384e"
                }}>
                  <strong>{label}</strong>
                  <div style={styles.muted}>{String(value)}</div>
                </div>
              ))}
            </section>

            <section style={styles.card}>
              <h2 style={{marginTop:0}}>Data Availability</h2>
              <p style={styles.muted}>
                The assistant only receives data actually available from the
                connected application stores.
              </p>
              {[
                "TomTom traffic segment",
                "Open-Meteo weather feed",
                "Derived traffic/weather alerts"
              ].map(item=>(
                <div key={item} style={{padding:"8px 0",color:"#86efac"}}>
                  ✓ {item}
                </div>
              ))}
              {[
                "Persistent emergency records",
                "Live parking inventory",
                "Physical infrastructure sensors",
                "Environmental sensor network"
              ].map(item=>(
                <div key={item} style={{padding:"8px 0",color:"#fbbf24"}}>
                  ! Not connected: {item}
                </div>
              ))}
            </section>
          </div>
        </section>

        <footer style={{...styles.muted,padding:"25px 0",fontSize:12}}>
          CitySmart AI uses the secure backend Groq endpoint. API keys remain
          server-side. AI recommendations are informational and do not control
          real traffic signals, emergency vehicles or city infrastructure.
        </footer>
      </div>
    </main>
  );
}