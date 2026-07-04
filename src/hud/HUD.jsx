/* ═══════════════════════════════════════════════════════════════
   HUD — Overlay layout container for all HUD panels
   ═══════════════════════════════════════════════════════════════ */

import React from 'react';
import useStore from '../store/useStore';
import useTrafficData from '../hooks/useTrafficData';
import StatsPanel from './StatsPanel';
import ControlPanel from './ControlPanel';
import JunctionPanel from './JunctionPanel';
import VehiclePanel from './VehiclePanel';
import LiveOpsPanel from './LiveOpsPanel';
import '../App.css';

export default function HUD() {
  // Initialize traffic data fetching
  useTrafficData();

  const dataMode = useStore((s) => s.dataMode);

  return (
    <div className="hud-overlay">
      <StatsPanel />
      <ControlPanel />
      <LiveOpsPanel />
      <JunctionPanel />
      <VehiclePanel />

      {dataMode === 'demo' && (
        <div className="demo-banner">
          ⚠ Showing demo data — add your TomTom key for live traffic
        </div>
      )}
    </div>
  );
}
