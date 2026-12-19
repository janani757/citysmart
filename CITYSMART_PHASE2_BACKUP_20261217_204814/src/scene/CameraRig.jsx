/* ═══════════════════════════════════════════════════════════════
   CameraRig — OrbitControls + cinematic auto-orbit
   ═══════════════════════════════════════════════════════════════ */

import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import useStore from '../store/useStore';
import {
  CAMERA_INITIAL_POSITION,
  CAMERA_LOOK_AT,
  CINEMATIC_ORBIT_SPEED,
  CAMERA_MIN_POLAR,
  CAMERA_MAX_POLAR,
  CAMERA_MIN_DISTANCE,
  CAMERA_MAX_DISTANCE,
} from '../config/constants';

const DEG2RAD = Math.PI / 180;

// Drone path definition
const droneCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 80, 450),
  new THREE.Vector3(150, 40, 200),
  new THREE.Vector3(220, 25, 0),
  new THREE.Vector3(100, 15, -150),
  new THREE.Vector3(0, 12, -220),
  new THREE.Vector3(-150, 25, -100),
  new THREE.Vector3(-250, 40, 150),
  new THREE.Vector3(0, 80, 450)
], true); // true = closed loop

export default function CameraRig() {
  const controlsRef = useRef();
  const cinematicMode = useStore((s) => s.cinematicMode);
  const droneMode = useStore((s) => s.droneMode);
  const { camera } = useThree();

  // Set initial camera position on mount
  useEffect(() => {
    camera.position.set(
      CAMERA_INITIAL_POSITION[0],
      CAMERA_INITIAL_POSITION[1],
      CAMERA_INITIAL_POSITION[2]
    );
    camera.lookAt(CAMERA_LOOK_AT[0], CAMERA_LOOK_AT[1], CAMERA_LOOK_AT[2]);
  }, [camera]);

  // Cinematic orbit: slowly rotate the azimuthal angle
  useFrame((r3fState, delta) => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    const storeState = useStore.getState();

    if (storeState.followingVehicle) {
      const pos = storeState.trackedPos;
      const tan = storeState.trackedTan;
      
      // Target is slightly ahead of the vehicle
      const targetX = pos.x + tan.x * 5;
      const targetY = pos.y;
      const targetZ = pos.z + tan.z * 5;
      
      // Camera is behind and above the vehicle
      const camX = pos.x - tan.x * 15;
      const camY = pos.y + 8;
      const camZ = pos.z - tan.z * 15;
      
      // Lerp for smooth following
      controls.target.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.1);
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.1);
      controls.update();
      return;
    }

    if (droneMode) {
      // Drone tour logic
      const t = (r3fState.clock.elapsedTime * 0.02) % 1; // Drone speed
      const pos = droneCurve.getPointAt(t);
      const lookAtPos = droneCurve.getPointAt((t + 0.01) % 1); // look slightly ahead

      camera.position.lerp(pos, 0.05);
      controls.target.lerp(lookAtPos, 0.05);
      controls.update();
      return;
    }

    if (cinematicMode) {
      const dt = Math.min(delta, 0.05);
      const angleIncrement = CINEMATIC_ORBIT_SPEED * DEG2RAD * dt;

      // Get current spherical position relative to target
      const offset = new THREE.Vector3().copy(camera.position).sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);

      // Rotate theta (azimuthal)
      spherical.theta += angleIncrement;

      // Apply back
      offset.setFromSpherical(spherical);
      camera.position.copy(controls.target).add(offset);

      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      target={[CAMERA_LOOK_AT[0], CAMERA_LOOK_AT[1], CAMERA_LOOK_AT[2]]}
      enableDamping
      dampingFactor={0.05}
      minPolarAngle={CAMERA_MIN_POLAR}
      maxPolarAngle={CAMERA_MAX_POLAR}
      minDistance={CAMERA_MIN_DISTANCE}
      maxDistance={CAMERA_MAX_DISTANCE}
      enablePan
      enableZoom
      makeDefault
    />
  );
}
