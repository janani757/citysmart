import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  INNER_CIRCLE_RADIUS,
  MIDDLE_CIRCLE_RADIUS,
  OUTER_CIRCLE_RADIUS,
  RADIAL_ROAD_WIDTH,
} from '../config/constants';
import useStore from '../store/useStore';

const MARKER_Y = 0.18;

const INCIDENT_POSITIONS = {
  closure: { radius: MIDDLE_CIRCLE_RADIUS + 8, angle: Math.PI * 0.2 },
  congestion: { radius: INNER_CIRCLE_RADIUS + 10, angle: Math.PI * 1.1 },
  weather: { radius: OUTER_CIRCLE_RADIUS + RADIAL_ROAD_WIDTH * 0.35, angle: Math.PI * 1.65 },
};

function getIncidentColor(severity) {
  if (severity === 'high') return '#ff5050';
  if (severity === 'medium') return '#ffaa00';
  return '#00e5ff';
}

function markerTransform(incident, index) {
  const base = INCIDENT_POSITIONS[incident.type] ?? {
    radius: MIDDLE_CIRCLE_RADIUS + 10,
    angle: index * Math.PI * 0.52,
  };
  const radius = base.radius + index * 5;
  const angle = base.angle + index * 0.16;

  return {
    position: [Math.cos(angle) * radius, MARKER_Y, Math.sin(angle) * radius],
    rotation: [-Math.PI / 2, 0, 0],
  };
}

function IncidentMarker({ incident, index }) {
  const groupRef = useRef();
  const color = getIncidentColor(incident.severity);
  const { position, rotation } = useMemo(
    () => markerTransform(incident, index),
    [incident, index]
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 3 + index) * 0.12;
    groupRef.current.scale.setScalar(pulse);
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh rotation={rotation} receiveShadow>
        <ringGeometry args={[3.8, 4.7, 48]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.75}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.2, 3.6, 24]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.1} />
      </mesh>
      <pointLight color={color} intensity={0.8} distance={28} decay={2} />
    </group>
  );
}

export default function IncidentMarkers() {
  const incidents = useStore((s) => s.incidents);
  const hologramMode = useStore((s) => s.hologramMode);

  if (hologramMode || incidents.length === 0) return null;

  return (
    <group name="incident-markers">
      {incidents.map((incident, index) => (
        <IncidentMarker key={incident.id} incident={incident} index={index} />
      ))}
    </group>
  );
}
