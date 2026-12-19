import React, { useEffect, useMemo, useRef, useState } from "react";
import useStore from "../store/useStore";

const API = (import.meta.env.VITE_API_BASE_URL || "https://citysmart.onrender.com").replace(/\/$/, "");
const STORAGE_KEY = "citysmart-ai-chat-v1";

const prompts = [
  "Analyze current traffic conditions",
  "Give me a city operations summary",
  "What should emergency teams prioritize?",
  "Explain the environmental risks",
  "Suggest ways to reduce congestion"
];

const welcome = {
  role: "assistant",
  content: "Hello! I'm CitySmart AI. I can help analyze traffic, emergency operations, parking, infrastructure, environmental indicators and city simulations. Ask me anything about the current city dashboard."
};

export default function CityAssistantDashboard() {
  const store = useStore();
  const [messages, setMessages] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) && saved.length ? saved : [welcome];
    } catch {
      return [welcome];
    }
  });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [apiStatus, setApiStatus] = useState("checking");
  const [apiInfo, setApiInfo] = useState(null);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const cityContext = useMemo(() => {
    const safe = {};
    const allowed = [
      "trafficData", "realtimeStatus", "speedHistory",
      "weather", "weatherData", "emergencyVehicles",
      "emergencyIncidents", "parkingLots",
      "infrastructureAssets", "environmentAreas"
    ];

    for (const key of allowed) {
      const value = store?.[key];
      if (value !== undefined) safe[key] = value;
    }

    return {
      city: "Connaught Place, New Delhi",
      capturedAt: new Date().toISOString(),
      data: safe,
      dataAvailability: {
        traffic: Boolean(safe.trafficData),
        emergency: Array.isArray(safe.emergencyIncidents),
        parking: Array.isArray(safe.parkingLots),
        infrastructure: Array.isArray(safe.infrastructureAssets),
        environment: Array.isArray(safe.environmentAreas)
      },
      instruction: "Use only supplied values as current application data. Identify demo or simulated values clearly. Never invent missing live readings."
    };
  }, [store]);

  useEffect(() => {
    let active = true;

    async function checkBackend() {
      try {
        const response = await fetch(`${API}/api/health`);
        if (!response.ok) throw new Error("Backend unavailable");
        const data = await response.json();
        if (active) {
          setApiInfo(data);
          setApiStatus(data.groq_configured ? "connected" : "not-configured");
        }
      } catch {
        if (active) setApiStatus("offline");
      }
    }

    checkBackend();
    const timer = setInterval(checkBackend, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
    } catch {
      // Chat remains usable if browser storage is unavailable.
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function sendMessage(text = input) {
    const question = text.trim();
    if (!question || busy) return;

    const userMessage = { role: "user", content: question };
    const previous = messages.filter(m => ["user", "assistant"].includes(m.role)).slice(-10);

    setMessages(current => [...current, userMessage]);
    setInput("");
    setError("");
    setBusy(true);

    try {
      const response = await fetch(`${API}/api/assistant/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          history: previous,
          city_context: cityContext
        })
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.detail || `AI service error (${response.status})`);
      }
      if (!result.answer) throw new Error("AI returned an empty response.");

      setMessages(current => [
        ...current,
        { role: "assistant", content: result.answer, model: result.model || "Groq AI" }
      ]);
    } catch (err) {
      setError(err.message || "Unable to contact CitySmart AI.");
      setMessages(current => [
        ...current,
        {
          role: "assistant",
          content: "I couldn't reach the AI service just now. Please check that the CitySmart backend is running and try again."
        }
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function clearChat() {
    const fresh = [welcome];
    setMessages(fresh);
    setError("");
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
  }

  const statusText = {
    checking: "CHECKING CONNECTION",
    connected: "GROQ AI CONNECTED",
    "not-configured": "AI KEY NOT CONFIGURED",
    offline: "BACKEND OFFLINE"
  }[apiStatus];

  return (
    <div className="cs-ai-page">
      <div className="cs-ai-heading">
        <div>
          <div className="cs-ai-kicker">CITY INTELLIGENCE / AI COPILOT</div>
          <h1>City Assistant</h1>
          <p>Your AI operations partner for understanding city conditions and making informed decisions.</p>
        </div>
        <div className={`cs-ai-connection ${apiStatus}`}>
          <span />
          {statusText}
        </div>
      </div>

      <div className="cs-ai-workspace">
        <aside className="cs-ai-side">
          <div className="cs-ai-side-title">CONVERSATION</div>
          <button className="cs-ai-new" onClick={clearChat}>+ New conversation</button>

          <div className="cs-ai-side-title cs-ai-cap-title">CAPABILITIES</div>
          {[
            ["?", "Traffic analysis", "Live feed when available"],
            ["?", "Emergency operations", "Incident overview"],
            ["?", "Smart infrastructure", "Parking and assets"],
            ["?", "Environment", "District indicators"],
            ["?", "Scenario planning", "Simulation insights"]
          ].map(([icon, title, detail]) => (
            <div className="cs-ai-capability" key={title}>
              <span>{icon}</span>
              <div><strong>{title}</strong><small>{detail}</small></div>
            </div>
          ))}

          <div className="cs-ai-context-note">
            <span className="cs-ai-live-dot" />
            <div>
              <strong>APPLICATION CONTEXT</strong>
              <small>Dashboard data is shared with the assistant. Demo and simulated values must be treated as such.</small>
            </div>
          </div>
        </aside>

        <section className="cs-ai-chat">
          <div className="cs-ai-chatbar">
            <div>
              <span className="cs-ai-avatar">?</span>
              <div><strong>CitySmart AI</strong><small>Urban intelligence assistant</small></div>
            </div>
            <button className="cs-ai-clear" onClick={clearChat}>Clear chat</button>
          </div>

          <div className="cs-ai-messages">
            {messages.map((message, index) => (
              <div className={`cs-ai-message ${message.role}`} key={`${index}-${message.role}`}>
                {message.role === "assistant" && <div className="cs-ai-message-avatar">?</div>}
                <div className="cs-ai-bubble">
                  <div className="cs-ai-message-label">
                    {message.role === "user" ? "YOU" : "CITYSMART AI"}
                    {message.model && <span>{message.model}</span>}
                  </div>
                  <div className="cs-ai-message-text">{message.content}</div>
                </div>
              </div>
            ))}
            {busy && (
              <div className="cs-ai-message assistant">
                <div className="cs-ai-message-avatar">?</div>
                <div className="cs-ai-bubble">
                  <div className="cs-ai-message-label">CITYSMART AI</div>
                  <div className="cs-ai-typing"><i /><i /><i /> <span>Analyzing city context...</span></div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {messages.length <= 1 && (
            <div className="cs-ai-suggestions">
              <div>TRY ASKING</div>
              <div className="cs-ai-prompt-grid">
                {prompts.map(prompt => (
                  <button key={prompt} onClick={() => sendMessage(prompt)} disabled={busy}>{prompt} <span>?</span></button>
                ))}
              </div>
            </div>
          )}

          {error && <div className="cs-ai-error">{error}</div>}

          <form className="cs-ai-composer" onSubmit={event => { event.preventDefault(); sendMessage(); }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask CitySmart AI about traffic, emergencies, parking or the environment..."
              rows={2}
              maxLength={4000}
              disabled={busy}
            />
            <div className="cs-ai-composer-bottom">
              <span>AI responses are decision support, not real-world control commands.</span>
              <button type="submit" disabled={busy || !input.trim()}>
                {busy ? "THINKING..." : "SEND MESSAGE"} <span>?</span>
              </button>
            </div>
          </form>
        </section>
      </div>
      <div className="cs-ai-footer">
        <span>API: {apiInfo?.service || "CitySmart API"}</span>
        <span>·</span>
        <span>Traffic provider: {apiInfo?.tomtom_configured ? "TomTom configured" : "Not configured"}</span>
        <span>·</span>
        <span>Chat history saved in this browser</span>
      </div>
    </div>
  );
}
