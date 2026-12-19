import CityIntelligenceConsole from "../CityIntelligenceConsole";
import React from "react";
import App from "../App";
import { AuthProvider } from "./AuthContext";
import { CityProvider } from "./CityProvider";
import CityWorkspacePanel, { CityLogin } from "./CityWorkspacePanel";

export default function CityPlatformShell() {
  return (
    <AuthProvider>
      <CityProvider>
        <><App /><CityIntelligenceConsole /></>
        <CityWorkspacePanel />
      </CityProvider>
    </AuthProvider>
  );
}

