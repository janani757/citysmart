/* ═══════════════════════════════════════════════════════════════
   JunctionPanel — Centered detail modal for Connaught Place
   ═══════════════════════════════════════════════════════════════ */

import React, { useMemo } from 'react';
import useStore from '../store/useStore';

export default function JunctionPanel() {
  const showJunctionPanel = useStore((s) => s.showJunctionPanel);
  const toggleJunctionPanel = useStore((s) => s.toggleJunctionPanel);
  const trafficData = useStore((s) => s.trafficData);
  const simStats = useStore((s) => s.simStats);

  const maxSpeed = useMemo(() => {
    return Math.max(trafficData.freeFlowSpeed ?? 60, trafficData.currentSpeed ?? 0, 1);
  }, [trafficData.freeFlowSpeed, trafficData.currentSpeed]);

  if (!showJunctionPanel) return null;

  const currentPct = ((trafficData.currentSpeed ?? 0) / maxSpeed) * 100;
  const freeFlowPct = ((trafficData.freeFlowSpeed ?? 0) / maxSpeed) * 100;
  const confidence = Math.round((trafficData.confidence ?? 0) * 100);

  return (
    <div className="junction-panel-backdrop">
      <div className="junction-panel glass">
        {/* Header */}
        <div className="junction-panel__header">
          <span className="junction-panel__title">Connaught Place Junction</span>
          <button className="junction-panel__close" onClick={toggleJunctionPanel}>
            ×
          </button>
        </div>

        {/* Speed Comparison */}
        <div className="junction-section">
          <div className="junction-section__label">Speed Comparison</div>
          <div className="speed-bars">
            <div className="speed-bar-row">
              <span className="speed-bar-label">Current</span>
              <div className="speed-bar-track">
                <div
                  className="speed-bar-fill speed-bar-fill--current"
                  style={{ width: `${currentPct}%` }}
                />
              </div>
              <span className="speed-bar-value">{trafficData.currentSpeed ?? 0} km/h</span>
            </div>
            <div className="speed-bar-row">
              <span className="speed-bar-label">Free Flow</span>
              <div className="speed-bar-track">
                <div
                  className="speed-bar-fill speed-bar-fill--freeflow"
                  style={{ width: `${freeFlowPct}%` }}
                />
              </div>
              <span className="speed-bar-value">{trafficData.freeFlowSpeed ?? 0} km/h</span>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="junction-section">
          <div className="junction-section__label">Status</div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <span
              className={`closure-badge ${trafficData.roadClosure ? 'closure-badge--closed' : 'closure-badge--open'}`}
            >
              {trafficData.roadClosure ? '🚫 Road Closed' : '✅ Road Open'}
            </span>
            <span
              className="closure-badge closure-badge--open"
              style={{
                background: 'rgba(0, 229, 255, 0.1)',
                borderColor: 'rgba(0, 229, 255, 0.2)',
                color: '#00e5ff',
              }}
            >
              Confidence: {confidence}%
            </span>
          </div>
        </div>

        {/* Simulated Stats */}
        <div className="junction-section">
          <div className="junction-section__label">Simulation Stats</div>
          <div className="junction-stats-grid">
            <div className="junction-stat">
              <div className="junction-stat__value">{simStats.totalVehicles}</div>
              <div className="junction-stat__label">Vehicles</div>
            </div>
            <div className="junction-stat">
              <div className="junction-stat__value">{simStats.avgFlow.toFixed(0)}</div>
              <div className="junction-stat__label">Flow (v/hr)</div>
            </div>
            <div className="junction-stat">
              <div className="junction-stat__value">{simStats.idlingCount}</div>
              <div className="junction-stat__label">Idling</div>
            </div>
            <div className="junction-stat">
              <div className="junction-stat__value">{simStats.networkHealth}</div>
              <div className="junction-stat__label">Health Score</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
