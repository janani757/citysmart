import React, { useState, useEffect } from 'react';
import useStore from '../store/useStore';

export default function VehiclePanel() {
  const followingVehicle = useStore((s) => s.followingVehicle);
  const setFollowingVehicle = useStore((s) => s.setFollowingVehicle);

  const [speed, setSpeed] = useState(0);

  // Update mock speed purely for visual effect in the HUD
  useEffect(() => {
    if (!followingVehicle) return;
    const interval = setInterval(() => {
      // Small random fluctuation to make speed look real
      const baseSpeed = followingVehicle.type === 'car' ? 45 : followingVehicle.type === 'auto' ? 35 : 25;
      setSpeed(baseSpeed + Math.floor(Math.random() * 5 - 2));
    }, 500);
    return () => clearInterval(interval);
  }, [followingVehicle]);

  if (!followingVehicle) return null;

  return (
    <div className="vehicle-panel glass" style={{ position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)', padding: '16px 24px', display: 'flex', gap: '32px', alignItems: 'center', pointerEvents: 'auto', border: '1px solid rgba(0, 229, 255, 0.4)', boxShadow: '0 0 20px rgba(0, 229, 255, 0.15)', background: 'rgba(5, 5, 10, 0.85)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span className="stat-label" style={{ color: '#00e5ff' }}>POV TARGET</span>
        <span className="stat-value">{followingVehicle.type.toUpperCase()}-{followingVehicle.index}</span>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span className="stat-label">LIVE SPEED</span>
        <span className="stat-value" style={{ color: '#fff' }}>{speed} <span style={{ fontSize: '12px', color: '#707080' }}>km/h</span></span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span className="stat-label">STATUS</span>
        <span className="stat-value" style={{ color: '#22cc44', fontSize: '16px' }}>● Flowing</span>
      </div>

      <button 
        onClick={() => setFollowingVehicle(null)}
        style={{ background: 'transparent', border: '1px solid rgba(255, 255, 255, 0.2)', color: '#fff', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer', fontFamily: 'Inter', fontSize: '12px' }}
        onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'; }}
        onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; }}
      >
        Exit POV
      </button>
    </div>
  );
}
