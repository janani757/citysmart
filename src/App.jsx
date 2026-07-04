/* ═══════════════════════════════════════════════════════════════
   App.jsx — Root Application Component
   Renders the HTML HUD overlays and the full-viewport R3F Canvas
   with high-fidelity lighting and shadow maps.
   ═══════════════════════════════════════════════════════════════ */

import React from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import Scene from './scene/Scene';
import HUD from './hud/HUD';
import { CAMERA_INITIAL_POSITION } from './config/constants';

export default function App() {
  return (
    <div className="app-container" style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      {/* ── 3D Viewport ── */}
      <div className="canvas-container" style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}>
        <Canvas
          shadows={{ type: THREE.PCFSoftShadowMap }}
          camera={{
            fov: 45,
            near: 1,
            far: 2000,
            position: CAMERA_INITIAL_POSITION,
          }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
            outputColorSpace: THREE.SRGBColorSpace,
            powerPreference: 'high-performance',
          }}
        >
          <Scene />
        </Canvas>
      </div>

      {/* ── 2D HUD overlays ── */}
      <HUD />
    </div>
  );
}
