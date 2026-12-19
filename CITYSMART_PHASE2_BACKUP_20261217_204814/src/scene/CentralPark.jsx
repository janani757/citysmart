/* ═══════════════════════════════════════════════════════════════
   CentralPark.jsx — Green lawn, pathways, fountain, flag, hedges
   ═══════════════════════════════════════════════════════════════ */

import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CENTRAL_PARK_RADIUS } from '../config/constants';
import useStore from '../store/useStore';

const PARK_RADIUS = CENTRAL_PARK_RADIUS - 5; // 145m
const LAWN_COLOR = '#3a7a3a';
const PATH_COLOR = '#b0a080';
const PARK_Y = 0.05;

/* ── Green lawn ────────────────────────────────────────── */
function Lawn({ hologramMode }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, PARK_Y, 0]} receiveShadow>
      <circleGeometry args={[PARK_RADIUS, 96]} />
      {hologramMode ? (
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.2} />
      ) : (
        <meshStandardMaterial color={LAWN_COLOR} roughness={0.92} metalness={0.02} />
      )}
    </mesh>
  );
}

/* ── Crossing pathways (4 paths at 0°/90°/45°/135°) ──── */
function Pathways({ hologramMode }) {
  const paths = useMemo(() => {
    if (hologramMode) return [];
    const angles = [0, Math.PI / 2, Math.PI / 4, (3 * Math.PI) / 4];
    return angles.map((angle, i) => ({
      key: i,
      position: [0, PARK_Y + 0.01, 0],
      rotation: [-Math.PI / 2, 0, angle],
    }));
  }, [hologramMode]);

  return (
    <>
      {paths.map((p) => (
        <mesh key={p.key} position={p.position} rotation={p.rotation} receiveShadow>
          <planeGeometry args={[3, PARK_RADIUS * 2 - 10]} />
          <meshStandardMaterial color={PATH_COLOR} roughness={0.8} metalness={0.05} />
        </mesh>
      ))}
    </>
  );
}

/* ── Central fountain ──────────────────────────────────── */
function Fountain({ hologramMode }) {
  const waterRef = useRef();

  // Animate water emissive pulsing
  useFrame((state) => {
    if (waterRef.current && !hologramMode) {
      const t = state.clock.elapsedTime;
      waterRef.current.emissiveIntensity = 0.3 + Math.sin(t * 2) * 0.15;
    }
  });

  if (hologramMode) {
    return (
      <group position={[0, PARK_Y, 0]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[12, 13, 0.8, 48]} />
          <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.4} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[0, PARK_Y, 0]}>
      {/* Outer basin */}
      <mesh position={[0, 0.4, 0]} receiveShadow>
        <cylinderGeometry args={[12, 13, 0.8, 48]} />
        <meshStandardMaterial color="#c0b8a0" roughness={0.6} metalness={0.15} />
      </mesh>

      {/* Water surface */}
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[11.5, 11.5, 0.1, 48]} />
        <meshStandardMaterial
          ref={waterRef}
          color="#4488aa"
          roughness={0.1}
          metalness={0.3}
          emissive="#88ccff"
          emissiveIntensity={0.3}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Inner pedestal */}
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[4, 5, 2.2, 32]} />
        <meshStandardMaterial color="#d0c8b0" roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Upper basin */}
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[5.5, 4, 1, 32]} />
        <meshStandardMaterial color="#c0b8a0" roughness={0.6} metalness={0.15} />
      </mesh>

      {/* Upper water */}
      <mesh position={[0, 3.55, 0]}>
        <cylinderGeometry args={[5, 5, 0.1, 32]} />
        <meshStandardMaterial
          color="#4488aa"
          roughness={0.1}
          metalness={0.3}
          emissive="#88ccff"
          emissiveIntensity={0.35}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Central spout */}
      <mesh position={[0, 5, 0]}>
        <cylinderGeometry args={[0.4, 0.6, 3, 16]} />
        <meshStandardMaterial color="#d0c8b0" roughness={0.5} metalness={0.1} />
      </mesh>
    </group>
  );
}

/* ── Flag pole with Indian tricolor ───────────────────── */
function FlagPole({ hologramMode }) {
  if (hologramMode) return null;
  return (
    <group position={[0, PARK_Y, 0]}>
      {/* Pole */}
      <mesh position={[0, 12.5, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 25, 8]} />
        <meshStandardMaterial color="#888888" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* Saffron stripe */}
      <mesh position={[1.5, 24, 0]}>
        <planeGeometry args={[3, 1]} />
        <meshStandardMaterial color="#FF9933" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* White stripe */}
      <mesh position={[1.5, 23, 0]}>
        <planeGeometry args={[3, 1]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* Green stripe */}
      <mesh position={[1.5, 22, 0]}>
        <planeGeometry args={[3, 1]} />
        <meshStandardMaterial color="#138808" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ── Hedge ring at perimeter ──────────────────────────── */
function HedgeRing({ hologramMode }) {
  const hedges = useMemo(() => {
    if (hologramMode) return [];
    const items = [];
    const hedgeR = PARK_RADIUS - 2;
    const count = 120;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      items.push({
        key: i,
        position: [
          Math.cos(angle) * hedgeR,
          PARK_Y + 0.6,
          Math.sin(angle) * hedgeR,
        ],
        rotation: [0, angle, 0],
      });
    }
    return items;
  }, [hologramMode]);

  return (
    <>
      {hedges.map((h) => (
        <mesh key={h.key} position={h.position} rotation={h.rotation} castShadow>
          <boxGeometry args={[2.2, 1.2, 1.0]} />
          <meshStandardMaterial color="#2a6a2a" roughness={0.9} metalness={0.02} />
        </mesh>
      ))}
    </>
  );
}

export default function CentralPark() {
  const toggleJunctionPanel = useStore((s) => s.toggleJunctionPanel);
  const hologramMode = useStore((s) => s.hologramMode);

  return (
    <group 
      name="central-park" 
      onClick={(e) => {
        e.stopPropagation();
        toggleJunctionPanel();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        document.body.style.cursor = 'auto';
      }}
    >
      <Lawn hologramMode={hologramMode} />
      <Pathways hologramMode={hologramMode} />
      <Fountain hologramMode={hologramMode} />
      <FlagPole hologramMode={hologramMode} />
      <HedgeRing hologramMode={hologramMode} />
    </group>
  );
}
