/* ═══════════════════════════════════════════════════════════════
   Scene.jsx — Core 3D Scene Composition Component
   Assembles all 3D environment components, simulation, lighting,
   post-processing, and interactive camera controls.
   ═══════════════════════════════════════════════════════════════ */

import React from 'react';
import Lighting from './Lighting';
import SkyDome from './SkyDome';
import Ground from './Ground';
import Roads from './Roads';
import Buildings from './Buildings';
import CentralPark from './CentralPark';
import Trees from './Trees';
import StreetFurniture from './StreetFurniture';
import TrafficSignals from './TrafficSignals';
import Vehicles from './Vehicles';
import IncidentMarkers from './IncidentMarkers';
import AdaptiveOpsOverlay from './AdaptiveOpsOverlay';
import CameraRig from './CameraRig';
import PostFX from './PostFX';
import Rain from './Rain';
import Labels from './Labels';

export default function Scene() {
  return (
    <>
      {/* ── Lighting & Atmosphere ── */}
      <Lighting />
      <SkyDome />

      {/* ── Environment Geometry ── */}
      <Ground />
      <Roads />
      <Buildings />
      <CentralPark />
      <Trees />
      <StreetFurniture />
      <Labels />

      {/* ── Simulation Elements ── */}
      <TrafficSignals />
      <Vehicles />
      <IncidentMarkers />
      <AdaptiveOpsOverlay />

      {/* ── Particle Weather ── */}
      <Rain />

      {/* ── Interactive Controls ── */}
      <CameraRig />

      {/* ── Image Post-Processing ── */}
      <PostFX />
    </>
  );
}
