import React from "react";
import { createRoot } from "react-dom/client";
import DigitalTwinSimulation from "./DigitalTwinSimulation";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <DigitalTwinSimulation />
  </React.StrictMode>
);
