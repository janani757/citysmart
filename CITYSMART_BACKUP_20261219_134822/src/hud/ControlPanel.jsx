/* ═══════════════════════════════════════════════════════════════
   ControlPanel — Mode toggles & junction button (top-right HUD)
   ═══════════════════════════════════════════════════════════════ */

import React from 'react';
import useStore from '../store/useStore';

export default function ControlPanel() {
  const timeOfDay = useStore((s) => s.timeOfDay);
  const setTimeOfDay = useStore((s) => s.setTimeOfDay);
  const timePlaying = useStore((s) => s.timePlaying);
  const toggleTimePlaying = useStore((s) => s.toggleTimePlaying);

  const nightMode = useStore((s) => s.nightMode);
  const toggleNight = useStore((s) => s.toggleNight);

  const rainMode = useStore((s) => s.rainMode);
  const toggleRain = useStore((s) => s.toggleRain);

  const cinematicMode = useStore((s) => s.cinematicMode);
  const toggleCinematic = useStore((s) => s.toggleCinematic);

  const droneMode = useStore((s) => s.droneMode);
  const toggleDrone = useStore((s) => s.toggleDrone);

  const hologramMode = useStore((s) => s.hologramMode);
  const toggleHologram = useStore((s) => s.toggleHologram);

  const followingVehicle = useStore((s) => s.followingVehicle);
  const setFollowingVehicle = useStore((s) => s.setFollowingVehicle);

  const togglePOV = () => {
    if (followingVehicle) {
      setFollowingVehicle(null);
    } else {
      setFollowingVehicle({ type: 'car', index: Math.floor(Math.random() * 600) });
    }
  };

  const simSpeed = useStore((s) => s.simSpeed);
  const cycleSimSpeed = useStore((s) => s.cycleSimSpeed);

  const dataMode = useStore((s) => s.dataMode);
  const setDataMode = useStore((s) => s.setDataMode);

  const toggleJunctionPanel = useStore((s) => s.toggleJunctionPanel);

  const handleDataToggle = () => {
    setDataMode(dataMode === 'live' ? 'demo' : 'live');
  };

  const handleTimeChange = (e) => {
    setTimeOfDay(parseFloat(e.target.value));
  };

  // Helper to format time (e.g. 17.5 -> "17:30")
  const formatTime = (time) => {
    const hrs = Math.floor(time);
    const mins = Math.round((time - hrs) * 60);
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  return (
    <div className="control-panel glass">
      <div className="control-buttons">
        {/* Night Mode */}
        <button
          className={`toggle-btn ${nightMode ? 'toggle-btn--active' : ''}`}
          onClick={toggleNight}
        >
          🌙 Night
        </button>

        {/* Rain Mode */}
        <button
          className={`toggle-btn ${rainMode ? 'toggle-btn--active' : ''}`}
          onClick={toggleRain}
        >
          🌧️ Rain
        </button>

        {/* Cinematic Mode */}
        <button
          className={`toggle-btn ${cinematicMode ? 'toggle-btn--active' : ''}`}
          onClick={toggleCinematic}
        >
          🎬 Cinematic
        </button>

        {/* Drone Tour Mode */}
        <button
          className={`toggle-btn ${droneMode ? 'toggle-btn--active' : ''}`}
          onClick={toggleDrone}
        >
          🚁 Drone Tour
        </button>

        {/* Hologram Mode */}
        <button
          className={`toggle-btn ${hologramMode ? 'toggle-btn--active' : ''}`}
          onClick={toggleHologram}
        >
          🌐 Hologram
        </button>

        {/* POV Mode */}
        <button
          className={`toggle-btn ${followingVehicle ? 'toggle-btn--active' : ''}`}
          onClick={togglePOV}
        >
          🎥 POV Track
        </button>

        {/* Sim Speed */}
        <button className="toggle-btn" onClick={cycleSimSpeed}>
          ⚡ {simSpeed}×
        </button>

        {/* Live / Demo Toggle */}
        <button
          className={`toggle-btn ${dataMode === 'live' ? 'toggle-btn--active' : ''}`}
          onClick={handleDataToggle}
        >
          <span className="data-toggle">
            <span className={`data-dot ${dataMode === 'live' ? 'data-dot--live' : 'data-dot--demo'}`} />
            {dataMode === 'live' ? 'LIVE' : 'DEMO'}
          </span>
        </button>

        {/* Junction Info */}
        <button className="toggle-btn" onClick={toggleJunctionPanel}>
          📍 Junction
        </button>
      </div>

      {/* Timeline Scrubber */}
      <div className="timeline-scrubber">
        <div className="timeline-header">
          <span>Time of Day</span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button 
              onClick={toggleTimePlaying}
              style={{ background: 'none', border: 'none', color: timePlaying ? '#00e5ff' : '#a0a0b0', cursor: 'pointer', fontSize: '14px' }}
              title="Auto-cycle day/night"
            >
              {timePlaying ? '⏸' : '▶'}
            </button>
            <span>{formatTime(timeOfDay)}</span>
          </div>
        </div>
        <input 
          type="range" 
          min="0" 
          max="24" 
          step="0.1" 
          value={timeOfDay} 
          onChange={handleTimeChange} 
          className="time-slider"
        />
        <div className="timeline-labels">
          <span>00:00</span>
          <span>12:00</span>
          <span>24:00</span>
        </div>
      </div>
    </div>
  );
}
