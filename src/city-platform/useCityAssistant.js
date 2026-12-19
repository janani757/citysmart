import { useState } from "react";
import { useCityPlatform } from "./CityPlatformProvider";

export function useCityAssistant() {
  const { apiBase, live } = useCityPlatform();
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask(message) {
    const question = String(message || "").trim();
    if (!question || busy) return;

    const next = [...messages, { role: "user", content: question }];
    setMessages(next);
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`${apiBase}/api/city/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          history: messages.slice(-12),
          city_context: live || {}
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "AI assistant request failed");
      }

      setMessages([
        ...next,
        { role: "assistant", content: data.reply }
      ]);
    } catch (err) {
      setError(err.message || "AI assistant unavailable");
    } finally {
      setBusy(false);
    }
  }

  return { messages, busy, error, ask };
}
