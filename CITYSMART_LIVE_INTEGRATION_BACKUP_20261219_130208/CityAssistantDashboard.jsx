import React, { useMemo, useState } from "react";
import {
  citySnapshot,
  getCityHealth,
  getCityRecommendations,
  answerCityQuestion
} from "./cityAssistantEngine";

const styles = {
  page: { minHeight: "100vh", background: "#080d18", color: "#e6edf8", fontFamily: "Inter, Segoe UI, sans-serif", padding: 26, boxSizing: "border-box" },
  wrap: { maxWidth: 1400, margin: "auto" },
  muted: { color: "#91a0b6" },
  card: { background: "#111a2a", border: "1px solid #29384e", borderRadius: 14, padding: 19 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(185px,1fr))", gap: 14, margin: "20px 0" },
  button: { background: "#2563eb", color: "white", border: 0, borderRadius: 9, padding: "11px 15px", cursor: "pointer", fontWeight: 700 },
  input: { background: "#0a1424", color: "#e6edf8", border: "1px solid #34445d", borderRadius: 9, padding: 12, width: "100%", boxSizing: "border-box" }
};

const prompts = [
  "Give me the overall city status",
  "Which areas have traffic congestion?",
  "How many parking slots are available?",
  "Show emergency incident status",
  "Which areas have high pollution?",
  "Give me city recommendations"
];

function Metric({ title, value, detail }) {
  return <div style={styles.card}>
    <div style={styles.muted}>{title}</div>
    <div style={{ fontSize: 29, fontWeight: 800, margin: "12px 0 5px" }}>{value}</div>
    <small style={styles.muted}>{detail}</small>
  </div>;
}

export default function CityAssistantDashboard() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hello! I'm the CitySmart Assistant. Ask me about traffic, parking, emergencies, pollution, infrastructure or city health." }
  ]);

  const health = useMemo(() => getCityHealth(), []);
  const recommendations = useMemo(() => getCityRecommendations(), []);

  function sendMessage(value = question) {
    const clean = value.trim();
    if (!clean) return;

    const response = answerCityQuestion(clean);
    setMessages(current => [
      ...current,
      { role: "user", text: clean },
      { role: "assistant", text: response }
    ]);
    setQuestion("");
  }

  return <main style={styles.page}>
    <div style={styles.wrap}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 15 }}>
        <div>
          <div style={{ color: "#60a5fa", fontSize: 12, fontWeight: 800, letterSpacing: 2 }}>CITYSMART / PHASE 06</div>
          <h1 style={{ fontSize: "clamp(28px,4vw,42px)", margin: "10px 0" }}>AI City Command Center</h1>
          <p style={styles.muted}>Conversational city intelligence across connected demo modules.</p>
        </div>
        <span style={{ background: "#49351b", color: "#fbbf24", padding: "7px 12px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>RULE-BASED DEMO</span>
      </header>

      <section style={styles.grid}>
        <Metric title="City Health Score" value={`${health.score}/100`} detail={health.status} />
        <Metric title="Traffic Congestion" value={`${citySnapshot.traffic.congestion}%`} detail={citySnapshot.traffic.status} />
        <Metric title="Available Parking" value={citySnapshot.parking.available} detail="Demo parking slots" />
        <Metric title="Active Emergencies" value={citySnapshot.emergency.activeIncidents} detail="Demo incidents" />
        <Metric title="Average AQI" value={citySnapshot.environment.averageAqi} detail="Demo environmental reading" />
        <Metric title="Infrastructure Faults" value={citySnapshot.infrastructure.faults} detail="Demo assets" />
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,350px),1fr))", gap: 18 }}>
        <div style={styles.card}>
          <h2 style={{ marginTop: 0 }}>City Assistant</h2>
          <p style={styles.muted}>Ask a question using natural language.</p>
          <div style={{ height: 350, overflowY: "auto", background: "#091321", borderRadius: 10, padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
            {messages.map((msg, index) => <div key={index} style={{
              alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "90%", padding: 12, borderRadius: 12,
              background: msg.role === "user" ? "#164e8a" : "#1b2a3c",
              whiteSpace: "pre-wrap", lineHeight: 1.5, fontSize: 14
            }}>
              <small style={{ display: "block", opacity: 0.7, marginBottom: 5 }}>{msg.role === "user" ? "YOU" : "CITYSMART ASSISTANT"}</small>
              {msg.text}
            </div>)}
          </div>
          <form onSubmit={e => { e.preventDefault(); sendMessage(); }} style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <input style={styles.input} value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about your city..." />
            <button style={styles.button} type="submit">Send</button>
          </form>
          <h3>Quick Questions</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {prompts.map(prompt => <button key={prompt} onClick={() => sendMessage(prompt)} style={{ ...styles.button, background: "#25364c", fontSize: 12 }}>{prompt}</button>)}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <section style={styles.card}>
            <h2 style={{ marginTop: 0 }}>City Intelligence Summary</h2>
            {[
              ["Traffic", `${citySnapshot.traffic.congestion}% congestion indicator`],
              ["Emergency", `${citySnapshot.emergency.pendingIncidents} pending incidents`],
              ["Parking", `${citySnapshot.parking.available} available slots`],
              ["Environment", `${citySnapshot.environment.highPollutionAreas.length} pollution alert area(s)`],
              ["Infrastructure", `${citySnapshot.infrastructure.faults} asset fault(s)`]
            ].map(([label, value]) => <div key={label} style={{ padding: "12px 0", borderBottom: "1px solid #29384e" }}>
              <strong>{label}</strong><div style={styles.muted}>{value}</div>
            </div>)}
          </section>

          <section style={styles.card}>
            <h2 style={{ marginTop: 0 }}>Recommended Actions</h2>
            {recommendations.map((item, index) => <div key={index} style={{ padding: 12, background: "#0a1424", borderRadius: 9, marginTop: 10 }}>
              <div style={{ color: item.priority === "CRITICAL" ? "#f87171" : item.priority === "HIGH" ? "#fbbf24" : "#60a5fa", fontSize: 11, fontWeight: 800 }}>{item.priority}</div>
              <strong>{item.title}</strong>
              <p style={{ ...styles.muted, marginBottom: 0, fontSize: 13 }}>{item.detail}</p>
            </div>)}
          </section>
        </div>
      </section>

      <footer style={{ ...styles.muted, padding: "25px 0", fontSize: 12 }}>
        CitySmart Phase 6 · Standalone prototype. Assistant responses use fixed demo snapshots and keyword matching; not an external LLM and not connected to live Phase 1–5 application data. No real emergency or infrastructure actions are performed.
      </footer>
    </div>
  </main>;
}
