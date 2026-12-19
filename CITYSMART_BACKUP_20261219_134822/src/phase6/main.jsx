import React from "react";
import { createRoot } from "react-dom/client";
import CityAssistantDashboard from "./CityAssistantDashboard";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <CityAssistantDashboard />
  </React.StrictMode>
);
