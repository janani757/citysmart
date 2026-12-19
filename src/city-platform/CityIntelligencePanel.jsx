import React, { useState } from "react";
import { useCityPlatform } from "./CityPlatformProvider";
import { useCityModuleIntelligence, useCityScenarioEngine } from "./cityIntelligence";
import { useCityAssistant } from "./useCityAssistant";
import "./city-platform.css";

function Metric({ label, value, source }) {
  return (
    <div className="cp-metric">
      <span>{label}</span>
      <strong>{value ?? "Unavailable"}</strong>
      <small>{source}</small>
    </div>
  );
}

export default function CityIntelligencePanel() {
  const city = useCityPlatform();
  const intelligence = useCityModuleIntelligence();
  const scenarios = useCityScenarioEngine();
  const assistant = useCityAssistant();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("overview");
  const [question, setQuestion] = useState("");
  const [scenario, setScenario] = useState("traffic_surge");
  const [simulation, setSimulation] = useState(null);

  const traffic = intelligence.traffic;
  const weather = intelligence.weather;

  async function submitQuestion(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
    setQuestion("");
    await assistant.ask(text);
  }

  return (
    <div className="cp-root">
      <button className="cp-launcher" onClick={() => setOpen(!open)}>
        {open ? "Close City Intelligence" : "City Intelligence"}
        <span className="cp-live-dot" />
      </button>

      {open && (
        <section className="cp-panel">
          <header className="cp-header">
            <div>
              <strong>CITYSMART / INTELLIGENCE</strong>
              <small>
                {city.loading ? "Connecting..." :
                  city.error ? "Connection issue" : "Data connection active"}
              </small>
            </div>
            <button onClick={city.refresh}>Refresh</button>
          </header>

          <nav className="cp-tabs">
            {["overview", "modules", "simulation", "assistant"].map(item => (
              <button
                key={item}
                className={tab === item ? "active" : ""}
                onClick={() => setTab(item)}
              >
                {item}
              </button>
            ))}
          </nav>

          {tab === "overview" && (
            <div className="cp-content">
              <h3>Live city feeds</h3>
              <div className="cp-grid">
                <Metric
                  label="Traffic speed"
                  value={traffic.available ? `${traffic.speed} km/h` : null}
                  source={traffic.source}
                />
                <Metric
                  label="Congestion"
                  value={traffic.available && traffic.congestion != null
                    ? `${traffic.congestion}%` : null}
                  source="Derived from TomTom flow speed"
                />
                <Metric
                  label="Temperature"
                  value={weather.available ? `${weather.temperature} °C` : null}
                  source={weather.source}
                />
                <Metric
                  label="Rainfall"
                  value={weather.available ? `${weather.rainfall} mm` : null}
                  source={weather.source}
                />
              </div>

              <p className="cp-note">
                Traffic and weather are external feeds. Parking occupancy,
                AQI sensors and emergency vehicle GPS are not connected
                unless a real data provider is configured.
              </p>

              {city.error && <p className="cp-error">{city.error}</p>}
              <small>Updated: {city.lastUpdated
                ? new Date(city.lastUpdated).toLocaleTimeString()
                : "Not yet available"}</small>
            </div>
          )}

          {tab === "modules" && (
            <div className="cp-content">
              <h3>Module data sources</h3>
              <div className="cp-source-row">
                <span>Traffic intelligence</span>
                <b>{traffic.available ? "LIVE API" : "UNAVAILABLE"}</b>
              </div>
              <div className="cp-source-row">
                <span>Weather intelligence</span>
                <b>{weather.available ? "LIVE API" : "UNAVAILABLE"}</b>
              </div>
              <div className="cp-source-row">
                <span>Emergency records</span>
                <b>APPLICATION DATA</b>
              </div>
              <div className="cp-source-row">
                <span>Parking / infrastructure</span>
                <b>APPLICATION DATA</b>
              </div>
              <div className="cp-source-row">
                <span>Environmental AQI</span>
                <b>NO SENSOR CONNECTED</b>
              </div>
              <div className="cp-source-row">
                <span>Digital twin scenarios</span>
                <b>SIMULATION</b>
              </div>
              <p className="cp-note">
                Application records are stored in SQLite. Existing phase
                screens may still have their own demo datasets until
                connected to these shared records.
              </p>
              <button onClick={city.refreshRecords}>Refresh records</button>
              <p>{city.records.length} saved application records</p>
            </div>
          )}

          {tab === "simulation" && (
            <div className="cp-content">
              <h3>Scenario simulation</h3>
              <select value={scenario} onChange={e => setScenario(e.target.value)}>
                <option value="traffic_surge">Traffic surge</option>
                <option value="heavy_rain">Heavy rainfall</option>
                <option value="road_closure">Road closure</option>
                <option value="emergency_priority">Emergency priority</option>
              </select>
              <button onClick={() =>
                setSimulation(scenarios.runScenario(scenario))
              }>
                Run scenario
              </button>
              {simulation && (
                <div className="cp-simulation-result">
                  <strong>{simulation.scenario.replaceAll("_", " ")}</strong>
                  <p>Estimated speed: {simulation.estimatedSpeed} km/h</p>
                  <p>Risk: {simulation.risk}</p>
                  <small>{simulation.source}</small>
                </div>
              )}
              <p className="cp-note">
                Scenario outputs are simulated estimates, not actual road
                conditions or emergency dispatch instructions.
              </p>
            </div>
          )}

          {tab === "assistant" && (
            <div className="cp-content">
              <h3>City AI assistant</h3>
              <div className="cp-chat">
                {assistant.messages.map((message, index) => (
                  <div className={`cp-message ${message.role}`} key={index}>
                    <b>{message.role === "user" ? "You" : "City AI"}</b>
                    <p>{message.content}</p>
                  </div>
                ))}
                {assistant.busy && <p>City AI is thinking...</p>}
              </div>
              {assistant.error && <p className="cp-error">{assistant.error}</p>}
              <form onSubmit={submitQuestion} className="cp-chat-form">
                <input
                  value={question}
                  onChange={e => setQuestion(e.target.value)}
                  placeholder="Ask about city traffic, weather..."
                />
                <button disabled={assistant.busy || !question.trim()}>
                  Send
                </button>
              </form>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
