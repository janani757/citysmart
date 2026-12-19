/* ═══════════════════════════════════════════════════════════════
   Roads.jsx — Concentric ring roads, radial roads, markings
   ═══════════════════════════════════════════════════════════════ */

import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import useStore from '../store/useStore';
import {
  INNER_CIRCLE_RADIUS,
  MIDDLE_CIRCLE_RADIUS,
  OUTER_CIRCLE_RADIUS,
  INNER_ROAD_WIDTH,
  MIDDLE_ROAD_WIDTH,
  OUTER_ROAD_WIDTH,
  RADIAL_ROAD_WIDTH,
  NUM_RADIAL_ROADS,
  CENTRAL_PARK_RADIUS,
} from '../config/constants';

const ROAD_COLOR = '#3a3a3a';
const ROAD_Y = 0.02;
const MARKING_Y = 0.04;
const SEGMENTS = 128;

/* ── helper: ring road ───────────────────────────────── */
function RingRoad({ radius, width, hologramMode, wetRoads }) {
  const innerRadius = radius - width / 2;
  const outerRadius = radius + width / 2;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ROAD_Y, 0]} receiveShadow>
      <ringGeometry args={[innerRadius, outerRadius, SEGMENTS]} />
      {hologramMode ? (
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.3} />
      ) : (
        <meshStandardMaterial
          color={wetRoads ? '#2d3134' : ROAD_COLOR}
          roughness={wetRoads ? 0.38 : 0.85}
          metalness={wetRoads ? 0.22 : 0.1}
        />
      )}
    </mesh>
  );
}

/* ── helper: lane markings (dashed center line on a ring road) ── */
function RingLaneMarkings({ radius, count = 180, hologramMode }) {
  const dashes = useMemo(() => {
    if (hologramMode) return null; // Hide markings in hologram mode
    const items = [];
    for (let i = 0; i < count; i += 2) {
      const angle = (i / count) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      items.push(
        <mesh
          key={i}
          position={[x, MARKING_Y, z]}
          rotation={[-Math.PI / 2, 0, -angle + Math.PI / 2]}
        >
          <planeGeometry args={[0.3, (2 * Math.PI * radius) / count * 0.7]} />
          <meshStandardMaterial color="#cccccc" roughness={0.5} />
        </mesh>
      );
    }
    return items;
  }, [radius, count, hologramMode]);

  return <>{dashes}</>;
}

/* ── helper: radial road ─────────────────────────────── */
function RadialRoad({ angle, hologramMode, wetRoads }) {
  const startR = CENTRAL_PARK_RADIUS;
  const endR = OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH + 250;
  const length = endR - startR;
  const midR = startR + length / 2;

  const x = Math.cos(angle) * midR;
  const z = Math.sin(angle) * midR;

  return (
    <mesh
      position={[x, ROAD_Y, z]}
      rotation={[-Math.PI / 2, 0, -angle + Math.PI / 2]}
      receiveShadow
    >
      <planeGeometry args={[RADIAL_ROAD_WIDTH, length]} />
      {hologramMode ? (
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.3} />
      ) : (
        <meshStandardMaterial
          color={wetRoads ? '#2d3134' : ROAD_COLOR}
          roughness={wetRoads ? 0.38 : 0.85}
          metalness={wetRoads ? 0.22 : 0.1}
        />
      )}
    </mesh>
  );
}

/* ── helper: dashed center-line on a radial road ─────── */
function RadialLaneMarkings({ angle, hologramMode }) {
  const startR = CENTRAL_PARK_RADIUS;
  const endR = OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH + 250;
  const dashLen = 3;
  const gap = 3;

  const dashes = useMemo(() => {
    if (hologramMode) return null;
    const items = [];
    for (let r = startR; r < endR; r += dashLen + gap) {
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      items.push(
        <mesh
          key={r}
          position={[x, MARKING_Y, z]}
          rotation={[-Math.PI / 2, 0, -angle + Math.PI / 2]}
        >
          <planeGeometry args={[0.3, dashLen]} />
          <meshStandardMaterial color="#cccccc" roughness={0.5} />
        </mesh>
      );
    }
    return items;
  }, [angle, hologramMode]);

  return <>{dashes}</>;
}

/* ── helper: zebra crossing at intersection ──────────── */
function ZebraCrossing({ angle, radius, hologramMode }) {
  const stripes = useMemo(() => {
    if (hologramMode) return null;
    const items = [];
    const numStripes = 6;
    const stripeWidth = 0.6;
    const stripeGap = 0.7;
    const crossingWidth = RADIAL_ROAD_WIDTH;
    const perpAngle = angle + Math.PI / 2;

    for (let i = 0; i < numStripes; i++) {
      const offset = (i - numStripes / 2 + 0.5) * (stripeWidth + stripeGap);
      const x = Math.cos(angle) * radius + Math.cos(perpAngle) * offset;
      const z = Math.sin(angle) * radius + Math.sin(perpAngle) * offset;

      items.push(
        <mesh
          key={i}
          position={[x, MARKING_Y, z]}
          rotation={[-Math.PI / 2, 0, -angle]}
        >
          <planeGeometry args={[crossingWidth * 0.85, stripeWidth]} />
          <meshStandardMaterial color="#eeeeee" roughness={0.4} />
        </mesh>
      );
    }
    return items;
  }, [angle, radius, hologramMode]);

  return <>{stripes}</>;
}

/* ── Congestion overlay on ring roads ─────────────────── */
function CongestionOverlay({ radius, width }) {
  const congestionFactor = useStore((s) => s.getCongestionFactor());
  const innerRadius = radius - width / 2;
  const outerRadius = radius + width / 2;

  const overlayColor = useMemo(() => {
    if (congestionFactor > 0.7) return '#22aa22'; // green — free flow
    if (congestionFactor > 0.4) return '#ddaa00'; // yellow — moderate
    return '#cc2222';                              // red — congested
  }, [congestionFactor]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ROAD_Y + 0.005, 0]}>
      <ringGeometry args={[innerRadius, outerRadius, SEGMENTS]} />
      <meshStandardMaterial
        color={overlayColor}
        transparent
        opacity={0.18}
        roughness={0.8}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ── Volumetric Heatmap Pillars ───────────────────────────── */
function HeatmapPillars() {
  const congestionFactor = useStore((s) => s.getCongestionFactor());
  const hologramMode = useStore((s) => s.hologramMode);
  const groupRef = useRef();

  const color = useMemo(() => {
    if (congestionFactor > 0.7) return new THREE.Color('#22aa22'); // green
    if (congestionFactor > 0.4) return new THREE.Color('#ddaa00'); // yellow
    return new THREE.Color('#ff2222');                             // red
  }, [congestionFactor]);

  useFrame((state) => {
    if (!groupRef.current || hologramMode) return;
    
    // Pulse effect
    const time = state.clock.elapsedTime;
    const pulse = (Math.sin(time * 2) * 0.5 + 0.5) * 0.4 + 0.1; 
    
    // Base intensity depends on how bad traffic is (0 to 1)
    // Congestion is worse when congestionFactor is LOWER (speed/freeFlow)
    const severity = 1.0 - congestionFactor;
    const targetOpacity = severity > 0.3 ? severity * pulse : 0.0;

    groupRef.current.children.forEach((mesh) => {
      mesh.material.opacity = THREE.MathUtils.lerp(mesh.material.opacity, targetOpacity, 0.05);
      mesh.material.color.lerp(color, 0.05);
    });
  });

  const pillars = useMemo(() => {
    const items = [];
    for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
      const angle = (i * Math.PI * 2) / NUM_RADIAL_ROADS;
      const x = Math.cos(angle) * INNER_CIRCLE_RADIUS;
      const z = Math.sin(angle) * INNER_CIRCLE_RADIUS;
      
      items.push(
        <mesh key={i} position={[x, 30, z]}>
          <cylinderGeometry args={[6, 6, 60, 16]} />
          <meshBasicMaterial 
            transparent 
            opacity={0.0} 
            blending={THREE.AdditiveBlending} 
            depthWrite={false} 
            side={THREE.DoubleSide}
          />
        </mesh>
      );
    }
    return items;
  }, []);

  if (hologramMode) return null;

  return <group ref={groupRef}>{pillars}</group>;
}

/* ═══════════════════════════════════════════════════════════════
   Main Roads Component
   ═══════════════════════════════════════════════════════════════ */
export default function Roads() {
  const hologramMode = useStore((s) => s.hologramMode);
  const weatherData = useStore((s) => s.weatherData);
  const wetRoads =
    (weatherData.precipitationMm ?? 0) > 0.2 || (weatherData.rainMm ?? 0) > 0.2;

  const radialAngles = useMemo(() => {
    const angles = [];
    for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
      angles.push((i * Math.PI * 2) / NUM_RADIAL_ROADS);
    }
    return angles;
  }, []);

  // Radii for zebra crossings — just beyond each ring road outer edge
  const crossingRadii = [
    INNER_CIRCLE_RADIUS - INNER_ROAD_WIDTH * 0.5,
    INNER_CIRCLE_RADIUS + INNER_ROAD_WIDTH * 0.5,
    MIDDLE_CIRCLE_RADIUS - MIDDLE_ROAD_WIDTH * 0.5,
    MIDDLE_CIRCLE_RADIUS + MIDDLE_ROAD_WIDTH * 0.5,
    OUTER_CIRCLE_RADIUS - OUTER_ROAD_WIDTH * 0.5,
    OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH * 0.5,
  ];

  return (
    <group name="roads">
      {/* ── Ring Roads ── */}
      <RingRoad radius={INNER_CIRCLE_RADIUS} width={INNER_ROAD_WIDTH} hologramMode={hologramMode} wetRoads={wetRoads} />
      <RingRoad radius={MIDDLE_CIRCLE_RADIUS} width={MIDDLE_ROAD_WIDTH} hologramMode={hologramMode} wetRoads={wetRoads} />
      <RingRoad radius={OUTER_CIRCLE_RADIUS} width={OUTER_ROAD_WIDTH} hologramMode={hologramMode} wetRoads={wetRoads} />

      {/* ── Congestion Overlays ── */}
      {!hologramMode && (
        <>
          <CongestionOverlay radius={INNER_CIRCLE_RADIUS} width={INNER_ROAD_WIDTH} />
          <CongestionOverlay radius={MIDDLE_CIRCLE_RADIUS} width={MIDDLE_ROAD_WIDTH} />
          <CongestionOverlay radius={OUTER_CIRCLE_RADIUS} width={OUTER_ROAD_WIDTH} />
        </>
      )}

      {/* ── Lane markings on ring roads ── */}
      <RingLaneMarkings radius={INNER_CIRCLE_RADIUS} count={200} hologramMode={hologramMode} />
      <RingLaneMarkings radius={MIDDLE_CIRCLE_RADIUS} count={260} hologramMode={hologramMode} />
      <RingLaneMarkings radius={OUTER_CIRCLE_RADIUS} count={360} hologramMode={hologramMode} />

      {/* ── Radial Roads ── */}
      {radialAngles.map((angle, i) => (
        <React.Fragment key={`radial-${i}`}>
          <RadialRoad angle={angle} hologramMode={hologramMode} wetRoads={wetRoads} />
          <RadialLaneMarkings angle={angle} hologramMode={hologramMode} />
        </React.Fragment>
      ))}

      {/* ── Zebra Crossings at major intersections ── */}
      {radialAngles.map((angle, i) =>
        crossingRadii.map((r, j) => (
          <ZebraCrossing key={`zebra-${i}-${j}`} angle={angle} radius={r} hologramMode={hologramMode} />
        ))
      )}

      {/* ── Volumetric Heatmap Beams ── */}
      <HeatmapPillars />
    </group>
  );
}
