import React from "react";
import { createRoot } from "react-dom/client";
import TrafficIntelligence from "./TrafficIntelligence";

function Phase2App() {
  return (
    <main style={{
      minHeight:"100vh",
      background:"#080f1d",
      padding:24,
      boxSizing:"border-box"
    }}>
      <TrafficIntelligence />
    </main>
  );
}

createRoot(document.getElementById("root")).render(<Phase2App />);
