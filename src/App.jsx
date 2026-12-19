import { withCityIntelligence } from "./components/withCityIntelligence";
import React, { useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";

import Scene from "./scene/Scene";
import HUD from "./hud/HUD";
import { CAMERA_INITIAL_POSITION } from "./config/constants";

import TrafficIntelligence from "./phase2/TrafficIntelligence";
import EmergencyManagement from "./phase3/EmergencyManagement";
import InfrastructureDashboard from "./phase4/InfrastructureDashboard";
import EnvironmentDashboard from "./phase5/EnvironmentDashboard";
import CityAssistantDashboard from "./phase6/CityAssistantDashboard";
import DigitalTwinSimulation from "./phase7/DigitalTwinSimulation";

import "./unified.css";


// Shared city intelligence connections
const TrafficIntelligenceConnected = withCityIntelligence(TrafficIntelligence, "traffic");
const EmergencyManagementConnected = withCityIntelligence(EmergencyManagement, "emergency");
const InfrastructureDashboardConnected = withCityIntelligence(InfrastructureDashboard, "infrastructure");
const EnvironmentDashboardConnected = withCityIntelligence(EnvironmentDashboard, "environment");
const CityAssistantDashboardConnected = withCityIntelligence(CityAssistantDashboard, "assistant");
const DigitalTwinSimulationConnected = withCityIntelligence(DigitalTwinSimulation, "simulation");
const navigation = [
  { id: "twin", icon: "â—ˆ", label: "3D Digital Twin", group: "CITY CORE" },
  { id: "traffic", icon: "â‡„", label: "Traffic Intelligence", group: "CITY CORE" },
  { id: "emergency", icon: "âœš", label: "Emergency Management", group: "OPERATIONS" },
  { id: "infrastructure", icon: "â–¦", label: "Smart Infrastructure", group: "OPERATIONS" },
  { id: "environment", icon: "â—‰", label: "Environment", group: "INTELLIGENCE" },
  { id: "assistant", icon: "âœ§", label: "AI City Assistant", group: "INTELLIGENCE" },
  { id: "simulation", icon: "âŒ˜", label: "Scenario Simulator", group: "INTELLIGENCE" }
];

const pageInfo = {
  twin: ["CITY DIGITAL TWIN", "Live 3D city visualization"],
  traffic: ["TRAFFIC INTELLIGENCE", "Traffic analytics and congestion insights"],
  emergency: ["EMERGENCY OPERATIONS", "Incident and emergency response management"],
  infrastructure: ["SMART INFRASTRUCTURE", "Parking and infrastructure management"],
  environment: ["ENVIRONMENTAL INTELLIGENCE", "Environmental indicators and risk insights"],
  assistant: ["AI CITY ASSISTANT", "Ask questions about city operations"],
  simulation: ["SCENARIO SIMULATOR", "Explore simulated city scenarios"]
};

function DigitalTwinView() {
  return (
    <div className="app-container citysmart-twin-viewport">
      <div className="canvas-container">
        <Canvas
          shadows={{ type: THREE.PCFSoftShadowMap }}
          camera={{
            fov: 45,
            near: 1,
            far: 2000,
            position: CAMERA_INITIAL_POSITION
          }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
            outputColorSpace: THREE.SRGBColorSpace,
            powerPreference: "high-performance"
          }}
        >
          <Scene />
        </Canvas>
      </div>
      <HUD />
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("twin");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const current = pageInfo[activePage];

  function renderPage() {
    switch (activePage) {
      case "twin":
        return <DigitalTwinView />;
      case "traffic":
        return <TrafficIntelligenceConnected />;
      case "emergency":
        return <EmergencyManagementConnected />;
      case "infrastructure":
        return <InfrastructureDashboardConnected />;
      case "environment":
        return <EnvironmentDashboardConnected />;
      case "assistant":
        return <CityAssistantDashboardConnected />;
      case "simulation":
        return <DigitalTwinSimulationConnected />;
      default:
        return <DigitalTwinView />;
    }
  }

  const groups = [...new Set(navigation.map(item => item.group))];

  return (
    <div className={`citysmart-shell ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
      <aside className="citysmart-sidebar">
        <div className="citysmart-brand">
          <div className="citysmart-brand-icon">C</div>
          {sidebarOpen && (
            <div className="citysmart-brand-text">
              <strong>CITYSMART</strong>
              <span>URBAN INTELLIGENCE</span>
            </div>
          )}
        </div>

        <button
          className="citysmart-collapse"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          title="Toggle sidebar"
        >
          {sidebarOpen ? "â€¹" : "â€º"}
        </button>

        <div className="citysmart-nav">
          {groups.map(group => (
            <div className="citysmart-nav-group" key={group}>
              {sidebarOpen && <div className="citysmart-nav-heading">{group}</div>}

              {navigation
                .filter(item => item.group === group)
                .map(item => (
                  <button
                    key={item.id}
                    className={`citysmart-nav-item ${activePage === item.id ? "active" : ""}`}
                    onClick={() => setActivePage(item.id)}
                    title={item.label}
                  >
                    <span className="citysmart-nav-icon">{item.icon}</span>
                    {sidebarOpen && <span>{item.label}</span>}
                    {activePage === item.id && <span className="citysmart-active-dot" />}
                  </button>
                ))}
            </div>
          ))}
        </div>

        <div className="citysmart-sidebar-bottom">
          <div className="citysmart-status-dot" />
          {sidebarOpen && (
            <div>
              <strong>PLATFORM ONLINE</strong>
              <span>CitySmart workspace</span>
            </div>
          )}
        </div>
      </aside>

      <main className="citysmart-main">
        <header className="citysmart-topbar">
          <div className="citysmart-topbar-left">
            <div className="citysmart-eyebrow">{current[0]}</div>
            <div className="citysmart-page-description">{current[1]}</div>
          </div>

          <div className="citysmart-topbar-right">
            <span className="citysmart-location">âŒ– CONNAUGHT PLACE Â· NEW DELHI</span>
            <span className="citysmart-online">
              <i /> SYSTEM ONLINE
            </span>
          </div>
        </header>

        <section className={`citysmart-content ${activePage === "twin" ? "twin-content" : ""}`}>
          {renderPage()}
        </section>
      </main>
    </div>
  );
}
