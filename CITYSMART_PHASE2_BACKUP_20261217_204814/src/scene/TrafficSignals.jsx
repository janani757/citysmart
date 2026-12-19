/* ═══════════════════════════════════════════════════════════════
   TrafficSignals.jsx — 3D traffic signal rendering + state machine
   16 signal groups at ring–radial intersections.
   Exports signalStates array for use by Vehicles.jsx.
   ═══════════════════════════════════════════════════════════════ */

import React, { useRef, useMemo, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  SIGNAL_CYCLE,
  NUM_RADIAL_ROADS,
  INNER_CIRCLE_RADIUS,
  MIDDLE_CIRCLE_RADIUS,
  OUTER_CIRCLE_RADIUS,
} from '../config/constants.js';
import useStore from '../store/useStore.js';

/* ── Signal state machine ──────────────────────────────────── */

const CYCLE_TOTAL = SIGNAL_CYCLE.green + SIGNAL_CYCLE.yellow + SIGNAL_CYCLE.red; // 58s
const NUM_SIGNAL_GROUPS = 16;     // 2 per radial (ring signal + radial signal)
const GROUP_OFFSET = CYCLE_TOTAL / NUM_SIGNAL_GROUPS; // stagger offset

/**
 * Shared mutable signal state array.
 * Exported so Vehicles.jsx can import and read it directly (no re-render).
 */
export const signalStates = new Array(NUM_SIGNAL_GROUPS);
for (let i = 0; i < NUM_SIGNAL_GROUPS; i++) {
  signalStates[i] = { state: 'green', group: i, phase: 0 };
}

// Internal accumulated time per group
const _accTime = new Float64Array(NUM_SIGNAL_GROUPS);

/** Determine signal state from cycle time */
function stateFromTime(t) {
  const cycleT = ((t % CYCLE_TOTAL) + CYCLE_TOTAL) % CYCLE_TOTAL;
  if (cycleT < SIGNAL_CYCLE.green) return 'green';
  if (cycleT < SIGNAL_CYCLE.green + SIGNAL_CYCLE.yellow) return 'yellow';
  return 'red';
}

/* ── Signal positions (at intersections) ───────────────────── */

const RADIAL_ANGLES = [];
for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
  RADIAL_ANGLES.push((i * Math.PI * 2) / NUM_RADIAL_ROADS);
}

const RING_RADII = [INNER_CIRCLE_RADIUS, MIDDLE_CIRCLE_RADIUS];

// Generate signal positions: 8 radials × 2 rings = 16
function generateSignalPositions() {
  const positions = [];
  for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
    const angle = RADIAL_ANGLES[i];
    for (const radius of RING_RADII) {
      // Position signal slightly offset from intersection (at road edge)
      const offset = 12; // meters from center of intersection
      positions.push({
        x: Math.cos(angle) * (radius + offset),
        y: 0,
        z: Math.sin(angle) * (radius + offset),
        group: positions.length,
      });
    }
  }
  return positions;
}

const SIGNAL_POSITIONS = generateSignalPositions();

/* ── Geometries & Materials (shared) ───────────────────────── */

const POLE_RADIUS = 0.15;
const POLE_HEIGHT = 6;
const LIGHT_RADIUS = 0.4;
const HOUSING_WIDTH = 1.2;
const HOUSING_HEIGHT = 3.6;
const HOUSING_DEPTH = 0.8;

/* ── Component ─────────────────────────────────────────────── */

function SignalHead({ position, groupIdx }) {
  const redRef = useRef();
  const yellowRef = useRef();
  const greenRef = useRef();

  // Store refs for frame updates
  const refsRef = useRef({ red: null, yellow: null, green: null });

  useFrame(() => {
    const signal = signalStates[groupIdx];
    if (!signal) return;

    const r = refsRef.current;
    if (redRef.current) r.red = redRef.current;
    if (yellowRef.current) r.yellow = yellowRef.current;
    if (greenRef.current) r.green = greenRef.current;

    // Set emissive intensities
    if (r.red) {
      r.red.emissiveIntensity = signal.state === 'red' ? 3 : 0.1;
    }
    if (r.yellow) {
      r.yellow.emissiveIntensity = signal.state === 'yellow' ? 3 : 0.1;
    }
    if (r.green) {
      r.green.emissiveIntensity = signal.state === 'green' ? 3 : 0.1;
    }
  });

  const px = position.x;
  const pz = position.z;

  return (
    <group position={[px, 0, pz]}>
      {/* Pole */}
      <mesh position={[0, POLE_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[POLE_RADIUS, POLE_RADIUS, POLE_HEIGHT, 6]} />
        <meshStandardMaterial color="#555555" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Housing box */}
      <mesh position={[0, POLE_HEIGHT + HOUSING_HEIGHT / 2, 0]}>
        <boxGeometry args={[HOUSING_WIDTH, HOUSING_HEIGHT, HOUSING_DEPTH]} />
        <meshStandardMaterial color="#222222" metalness={0.3} roughness={0.6} />
      </mesh>

      {/* Red light (top) */}
      <mesh position={[0, POLE_HEIGHT + HOUSING_HEIGHT - 0.6, HOUSING_DEPTH / 2 + 0.05]}>
        <sphereGeometry args={[LIGHT_RADIUS, 8, 8]} />
        <meshStandardMaterial
          ref={redRef}
          color="#ff0000"
          emissive="#ff0000"
          emissiveIntensity={0.1}
        />
      </mesh>

      {/* Yellow light (middle) */}
      <mesh position={[0, POLE_HEIGHT + HOUSING_HEIGHT / 2, HOUSING_DEPTH / 2 + 0.05]}>
        <sphereGeometry args={[LIGHT_RADIUS, 8, 8]} />
        <meshStandardMaterial
          ref={yellowRef}
          color="#ffaa00"
          emissive="#ffaa00"
          emissiveIntensity={0.1}
        />
      </mesh>

      {/* Green light (bottom) */}
      <mesh position={[0, POLE_HEIGHT + 0.6, HOUSING_DEPTH / 2 + 0.05]}>
        <sphereGeometry args={[LIGHT_RADIUS, 8, 8]} />
        <meshStandardMaterial
          ref={greenRef}
          color="#00ff00"
          emissive="#00ff00"
          emissiveIntensity={0.1}
        />
      </mesh>
    </group>
  );
}

const MemoizedSignalHead = React.memo(SignalHead);

export default function TrafficSignals() {
  const simSpeed = useStore((s) => s.simSpeed);
  const simSpeedRef = useRef(simSpeed);

  // Keep simSpeed ref current without re-rendering
  useFrame(() => {
    simSpeedRef.current = useStore.getState().simSpeed;
  });

  // Advance all signal timers
  useFrame((_, delta) => {
    const speed = simSpeedRef.current;
    const dt = Math.min(delta, 0.1) * speed;

    for (let i = 0; i < NUM_SIGNAL_GROUPS; i++) {
      _accTime[i] += dt;
      // Apply stagger offset
      const effectiveTime = _accTime[i] + i * GROUP_OFFSET;
      signalStates[i].state = stateFromTime(effectiveTime);
      signalStates[i].phase = effectiveTime % CYCLE_TOTAL;
    }
  });

  return (
    <group name="traffic-signals">
      {SIGNAL_POSITIONS.map((pos, idx) => (
        <MemoizedSignalHead
          key={idx}
          position={pos}
          groupIdx={pos.group}
        />
      ))}
    </group>
  );
}
