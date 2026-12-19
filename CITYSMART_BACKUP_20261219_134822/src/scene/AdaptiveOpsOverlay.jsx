import React, { useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  INNER_CIRCLE_RADIUS,
  MIDDLE_CIRCLE_RADIUS,
  NUM_RADIAL_ROADS,
  RADIAL_ROAD_WIDTH,
} from '../config/constants';
import useStore from '../store/useStore';
import { signalStates } from './TrafficSignals';

const SIGNAL_OFFSET = 12;
const QUEUE_Y = 0.11;
const HALO_Y = 0.16;
const LABEL_Y = 18;

const PRIORITY_COLOR = {
  normal: '#22c55e',
  elevated: '#ffaa00',
  critical: '#ff5050',
};

function signalPositions() {
  const positions = [];
  const radii = [INNER_CIRCLE_RADIUS, MIDDLE_CIRCLE_RADIUS];

  for (let radial = 0; radial < NUM_RADIAL_ROADS; radial++) {
    const angle = (radial * Math.PI * 2) / NUM_RADIAL_ROADS;
    for (const radius of radii) {
      positions.push({
        angle,
        group: positions.length,
        x: Math.cos(angle) * (radius + SIGNAL_OFFSET),
        z: Math.sin(angle) * (radius + SIGNAL_OFFSET),
      });
    }
  }

  return positions;
}

function colorForSignal(state) {
  if (state === 'green') return '#22c55e';
  if (state === 'yellow') return '#ffaa00';
  return '#ff5050';
}

function SignalHalo({ position, groupIdx, priority }) {
  const meshRef = useRef();
  const materialRef = useRef();

  useFrame((state) => {
    const signal = signalStates[groupIdx];
    if (!meshRef.current || !materialRef.current || !signal) return;

    const pulse = Math.sin(state.clock.elapsedTime * 3 + groupIdx * 0.3) * 0.5 + 0.5;
    const isRecommended =
      priority !== 'normal' && signal.state === 'green' && groupIdx % 2 === 0;
    const opacity = isRecommended ? 0.38 + pulse * 0.22 : 0.08;

    materialRef.current.opacity = opacity;
    materialRef.current.color.set(colorForSignal(signal.state));
    meshRef.current.scale.setScalar(isRecommended ? 1.15 + pulse * 0.08 : 1);
  });

  return (
    <mesh
      ref={meshRef}
      position={[position.x, HALO_Y, position.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={4}
    >
      <ringGeometry args={[5.5, 7.5, 48]} />
      <meshBasicMaterial
        ref={materialRef}
        color="#22c55e"
        transparent
        opacity={0.1}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function QueueRibbon({ angle, radius, index, congestionFactor, priority }) {
  const meshRef = useRef();
  const materialRef = useRef();
  const severity = Math.max(0, Math.min(1, 1 - congestionFactor));
  const length = 28 + severity * 62 + (priority === 'critical' ? 22 : 0);
  const width = RADIAL_ROAD_WIDTH * 0.26;
  const offset = 36 + index * 8;
  const x = Math.cos(angle) * (radius + offset);
  const z = Math.sin(angle) * (radius + offset);
  const color = PRIORITY_COLOR[priority] ?? PRIORITY_COLOR.normal;

  useFrame((state) => {
    if (!meshRef.current || !materialRef.current) return;
    const pulse = Math.sin(state.clock.elapsedTime * 2.5 + index) * 0.5 + 0.5;
    materialRef.current.opacity = severity > 0.2 ? 0.18 + severity * 0.35 + pulse * 0.06 : 0.08;
    meshRef.current.scale.y = 1 + pulse * 0.05;
  });

  return (
    <mesh
      ref={meshRef}
      position={[x, QUEUE_Y, z]}
      rotation={[-Math.PI / 2, 0, -angle + Math.PI / 2]}
      renderOrder={3}
    >
      <planeGeometry args={[width, length]} />
      <meshBasicMaterial
        ref={materialRef}
        color={color}
        transparent
        opacity={0.12}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function AdaptiveLabel({ priority, adaptivePlan, incidents }) {
  const color = PRIORITY_COLOR[priority] ?? PRIORITY_COLOR.normal;
  const title = priority === 'normal' ? 'Signal Plan Stable' : 'Adaptive Signal Plan';
  const delta = adaptivePlan.suggestedGreenDeltaSec;

  return (
    <Html position={[0, LABEL_Y, -MIDDLE_CIRCLE_RADIUS - 30]} center zIndexRange={[90, 0]}>
      <div
        style={{
          minWidth: '220px',
          padding: '9px 11px',
          border: `1px solid ${color}`,
          borderRadius: '8px',
          background: 'rgba(8, 10, 18, 0.72)',
          boxShadow: `0 0 18px ${color}55`,
          color: '#f8fafc',
          fontFamily: 'Inter, sans-serif',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            color,
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '1px',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </div>
        <div style={{ marginTop: '4px', fontSize: '11px', lineHeight: 1.35 }}>
          Green {delta > 0 ? '+' : ''}{delta}s | Incidents {incidents.length} | Confidence{' '}
          {Math.round((adaptivePlan.confidence ?? 0) * 100)}%
        </div>
      </div>
    </Html>
  );
}

export default function AdaptiveOpsOverlay() {
  const hologramMode = useStore((s) => s.hologramMode);
  const adaptivePlan = useStore((s) => s.adaptivePlan);
  const incidents = useStore((s) => s.incidents);
  const congestionFactor = useStore((s) => s.getCongestionFactor());
  const positions = useMemo(signalPositions, []);
  const priority = adaptivePlan.priority ?? 'normal';
  const showQueue = priority !== 'normal' || incidents.length > 0 || congestionFactor < 0.72;
  const queueAngles = useMemo(
    () => Array.from({ length: NUM_RADIAL_ROADS }, (_, i) => (i * Math.PI * 2) / NUM_RADIAL_ROADS),
    []
  );

  if (hologramMode) return null;

  return (
    <group name="adaptive-ops-overlay">
      {positions.map((position) => (
        <SignalHalo
          key={`signal-halo-${position.group}`}
          position={position}
          groupIdx={position.group}
          priority={priority}
        />
      ))}

      {showQueue &&
        queueAngles.map((angle, index) => (
          <QueueRibbon
            key={`queue-ribbon-${index}`}
            angle={angle}
            radius={INNER_CIRCLE_RADIUS}
            index={index}
            congestionFactor={congestionFactor}
            priority={priority}
          />
        ))}

      <AdaptiveLabel priority={priority} adaptivePlan={adaptivePlan} incidents={incidents} />
    </group>
  );
}
