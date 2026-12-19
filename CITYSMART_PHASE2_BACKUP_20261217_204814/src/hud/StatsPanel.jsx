/* ═══════════════════════════════════════════════════════════════
   StatsPanel — Traffic stats (top-left HUD)
   ═══════════════════════════════════════════════════════════════ */

import React, { useMemo } from 'react';
import useStore from '../store/useStore';

function getHealthColor(health) {
  if (health >= 70) return '#22c55e';
  if (health >= 40) return '#eab308';
  return '#ff5050';
}

export default function StatsPanel() {
  const trafficData = useStore((s) => s.trafficData);
  const simStats = useStore((s) => s.simStats);
  const speedHistory = useStore((s) => s.speedHistory);

  const health = useMemo(() => {
    const fs = trafficData.freeFlowSpeed;
    if (!fs || fs === 0) return 0;
    return Math.max(0, Math.min(100, Math.round((trafficData.currentSpeed / fs) * 100)));
  }, [trafficData.currentSpeed, trafficData.freeFlowSpeed]);

  const avgDelay = useMemo(() => {
    const delay = (trafficData.currentTravelTime ?? 0) - (trafficData.freeFlowTravelTime ?? 0);
    return Math.max(0, delay);
  }, [trafficData.currentTravelTime, trafficData.freeFlowTravelTime]);

  const healthColor = getHealthColor(health);

  return (
    <div className="stats-panel glass">
      <div className="stats-panel__title">Traffic Overview</div>

      {/* Network Health */}
      <div className="stat-row" style={{ flexDirection: 'column', gap: 2 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="stat-label">Network Health</span>
          <span className="stat-value" style={{ color: healthColor, fontSize: 18 }}>
            {health}<span className="stat-unit">%</span>
          </span>
        </div>
        <div className="health-bar">
          <div
            className="health-bar__fill"
            style={{
              width: `${health}%`,
              backgroundColor: healthColor,
            }}
          />
        </div>
      </div>

      <div className="stat-separator" />

      {/* Avg Junction Flow */}
      <div className="stat-row">
        <span className="stat-label">Avg Flow</span>
        <span className="stat-value">
          {simStats.avgFlow.toFixed(0)}<span className="stat-unit">v/hr</span>
        </span>
      </div>

      {/* Avg Delay */}
      <div className="stat-row">
        <span className="stat-label">Avg Delay</span>
        <span className="stat-value" style={{ color: avgDelay > 60 ? '#ff6b35' : '#00e5ff' }}>
          {avgDelay}<span className="stat-unit">s</span>
        </span>
      </div>

      <div className="stat-separator" />

      {/* CO₂ Estimate */}
      <div className="stat-row" style={{ flexDirection: 'column', gap: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="stat-label">CO₂</span>
          <span className="stat-value" style={{ fontSize: 18 }}>
            {simStats.co2.toFixed(1)}<span className="stat-unit">kg/hr</span>
          </span>
        </div>
        <div className="stat-sub">modelled estimate</div>
      </div>

      {/* Fuel Estimate */}
      <div className="stat-row" style={{ flexDirection: 'column', gap: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="stat-label">Fuel</span>
          <span className="stat-value" style={{ fontSize: 18 }}>
            {simStats.fuel.toFixed(1)}<span className="stat-unit">L/hr</span>
          </span>
        </div>
        <div className="stat-sub">modelled estimate</div>
      </div>
      <div className="stat-separator" />

      {/* Speed History Chart */}
      <div className="stat-row" style={{ flexDirection: 'column', gap: 6 }}>
        <span className="stat-label">Speed History (Live)</span>
        <div className="speed-history-chart">
          {speedHistory.length > 1 ? (
            <svg width="100%" height="40" viewBox="0 0 100 40" preserveAspectRatio="none">
              {/* Freeflow line (dashed) */}
              <line x1="0" y1="5" x2="100" y2="5" stroke="#22c55e" strokeWidth="1" strokeDasharray="2,2" />
              
              {/* History line */}
              <polyline
                points={speedHistory.map((pt, i) => {
                  const x = (i / (speedHistory.length - 1)) * 100;
                  // Map speed from 0 - max(freeflow, max_current) to Y coordinates 40 - 0
                  const maxSpeed = Math.max(...speedHistory.map(p => Math.max(p.freeFlowSpeed, p.currentSpeed)), 1);
                  const y = 40 - (pt.currentSpeed / maxSpeed) * 35; // Leave top 5px for freeflow
                  return `${x},${y}`;
                }).join(' ')}
                fill="none"
                stroke="#00e5ff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <div className="chart-placeholder">Collecting data...</div>
          )}
        </div>
      </div>
    </div>
  );
}
