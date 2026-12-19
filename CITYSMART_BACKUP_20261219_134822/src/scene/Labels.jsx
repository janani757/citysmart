import React from 'react';
import { Html } from '@react-three/drei';
import useStore from '../store/useStore';

function FloatingLabel({ position, title, subtitle }) {
  const hologramMode = useStore((s) => s.hologramMode);

  return (
    <Html position={position} center zIndexRange={[100, 0]}>
      <div
        style={{
          background: hologramMode ? 'rgba(0, 229, 255, 0.1)' : 'rgba(10, 10, 20, 0.7)',
          backdropFilter: 'blur(8px)',
          border: `1px solid ${hologramMode ? 'rgba(0, 229, 255, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
          padding: '8px 12px',
          borderRadius: '8px',
          color: hologramMode ? '#00e5ff' : '#ffffff',
          fontFamily: 'Inter, sans-serif',
          pointerEvents: 'none',
          boxShadow: hologramMode ? '0 0 10px rgba(0, 229, 255, 0.3)' : 'none',
          transform: 'translateY(-20px)',
          transition: 'all 0.3s ease',
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: '10px', opacity: 0.7, marginTop: '2px', fontFamily: 'JetBrains Mono, monospace' }}>
            {subtitle}
          </div>
        )}
      </div>
      {/* Small dot connecting the label to the ground */}
      <div 
        style={{
          width: '2px',
          height: '20px',
          background: hologramMode ? 'rgba(0, 229, 255, 0.5)' : 'rgba(255, 255, 255, 0.3)',
          margin: '0 auto',
        }}
      />
    </Html>
  );
}

export default function Labels() {
  return (
    <group name="floating-labels">
      <FloatingLabel position={[0, 10, 0]} title="Central Park" subtitle="Rajiv Chowk Metro" />
      <FloatingLabel position={[220, 15, 0]} title="Inner Circle" subtitle="Block A" />
      <FloatingLabel position={[-320, 20, -100]} title="Outer Circle" subtitle="Radial Road 4" />
      <FloatingLabel position={[0, 12, 195]} title="Palika Bazaar" subtitle="Underground Market" />
    </group>
  );
}
