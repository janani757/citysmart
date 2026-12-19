import React from "react";
import { createRoot } from "react-dom/client";
import EnvironmentDashboard from "./EnvironmentDashboard";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <EnvironmentDashboard />
  </React.StrictMode>
);
