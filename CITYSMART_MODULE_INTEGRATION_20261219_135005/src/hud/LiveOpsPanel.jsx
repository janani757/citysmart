import React, { useMemo } from 'react';
import useStore from '../store/useStore';

function formatTime(value) {
  if (!value) return '--:--:--';
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function priorityClass(priority) {
  if (priority === 'critical') return 'live-ops-badge--critical';
  if (priority === 'elevated') return 'live-ops-badge--elevated';
  return 'live-ops-badge--normal';
}

export default function LiveOpsPanel() {
  const dataMode = useStore((s) => s.dataMode);
  const setDataMode = useStore((s) => s.setDataMode);
  const weatherData = useStore((s) => s.weatherData);
  const incidents = useStore((s) => s.incidents);
  const adaptivePlan = useStore((s) => s.adaptivePlan);
  const realtimeStatus = useStore((s) => s.realtimeStatus);
  const replaySnapshots = useStore((s) => s.replaySnapshots);
  const replayIndex = useStore((s) => s.replayIndex);
  const applyReplaySnapshot = useStore((s) => s.applyReplaySnapshot);

  const activeIncidents = useMemo(() => incidents.slice(0, 3), [incidents]);
  const canReplay = replaySnapshots.length > 0;

  return (
    <section className="live-ops-panel glass" aria-label="Live operations">
      <div className="live-ops-header">
        <div>
          <h2 className="live-ops-title">Live Ops</h2>
          <p className="live-ops-subtitle">{realtimeStatus.message}</p>
        </div>
        <span className={`live-ops-badge ${priorityClass(adaptivePlan.priority)}`}>
          {adaptivePlan.priority}
        </span>
      </div>

      <div className="live-ops-grid">
        <div className="live-ops-metric">
          <span className="live-ops-label">Traffic</span>
          <strong>{realtimeStatus.traffic}</strong>
        </div>
        <div className="live-ops-metric">
          <span className="live-ops-label">Weather</span>
          <strong>{realtimeStatus.weather}</strong>
        </div>
        <div className="live-ops-metric">
          <span className="live-ops-label">Updated</span>
          <strong>{formatTime(realtimeStatus.updatedAt)}</strong>
        </div>
      </div>

      <div className="live-ops-weather">
        <strong>{weatherData.temperatureC}C</strong>
        <span>{weatherData.label}</span>
        <span>{weatherData.rainMm || weatherData.precipitationMm} mm</span>
        <span>{weatherData.windKph} kph</span>
      </div>

      <div className="live-ops-plan">
        <p>{adaptivePlan.recommendation}</p>
        <div>
          <span>Green {adaptivePlan.suggestedGreenDeltaSec > 0 ? '+' : ''}{adaptivePlan.suggestedGreenDeltaSec}s</span>
          <span>Delay -{adaptivePlan.expectedDelayReductionPct}%</span>
          <span>CO2 -{adaptivePlan.expectedCo2ReductionPct}%</span>
        </div>
      </div>

      <div className="live-ops-incidents">
        <div className="live-ops-section-title">
          <span>Incidents</span>
          <strong>{incidents.length}</strong>
        </div>
        {activeIncidents.length ? (
          activeIncidents.map((incident) => (
            <div key={incident.id} className={`incident-row incident-row--${incident.severity}`}>
              <span>{incident.title}</span>
              <small>{incident.location}</small>
            </div>
          ))
        ) : (
          <div className="incident-empty">Network clear</div>
        )}
      </div>

      <div className="live-ops-controls">
        <button
          className={`mode-chip ${dataMode === 'live' ? 'mode-chip--active' : ''}`}
          type="button"
          onClick={() => setDataMode('live')}
        >
          Live
        </button>
        <button
          className={`mode-chip ${dataMode === 'demo' ? 'mode-chip--active' : ''}`}
          type="button"
          onClick={() => setDataMode('demo')}
        >
          Demo
        </button>
        <button
          className={`mode-chip ${dataMode === 'replay' ? 'mode-chip--active' : ''}`}
          type="button"
          disabled={!canReplay}
          onClick={() => applyReplaySnapshot(replaySnapshots.length - 1)}
        >
          Replay
        </button>
      </div>

      {canReplay && (
        <input
          className="replay-slider"
          type="range"
          min="0"
          max={replaySnapshots.length - 1}
          value={replayIndex}
          onChange={(event) => applyReplaySnapshot(Number(event.target.value))}
          aria-label="Replay snapshot"
        />
      )}
    </section>
  );
}
