/* ═══════════════════════════════════════════════════════════════
   Ground.jsx — Large ground plane with subtle CP highlight
   ═══════════════════════════════════════════════════════════════ */

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial, Grid } from '@react-three/drei';
import useStore from '../store/useStore';
import { OUTER_CIRCLE_RADIUS, OUTER_ROAD_WIDTH } from '../config/constants';

export default function Ground() {
  const rainMode = useStore((s) => s.rainMode);
  const hologramMode = useStore((s) => s.hologramMode);

  // Subtle lighter circle under CP using a canvas texture
  const groundTexture = useMemo(() => {
    const size = 2048;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base dark asphalt
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, size, size);

    // Subtle lighter area under CP — radial gradient at center
    const cpRadius = (OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH + 80) / 2000; // normalized
    const gradient = ctx.createRadialGradient(
      size / 2, size / 2, 0,
      size / 2, size / 2, cpRadius * size
    );
    gradient.addColorStop(0, 'rgba(60, 58, 54, 0.6)');
    gradient.addColorStop(0.7, 'rgba(50, 48, 45, 0.3)');
    gradient.addColorStop(1, 'rgba(26, 26, 26, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  }, []);

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.1, 0]}
        receiveShadow
      >
        <planeGeometry args={[2000, 2000]} />
        {hologramMode ? (
          <meshBasicMaterial color="#000000" />
        ) : rainMode ? (
          <MeshReflectorMaterial
            map={groundTexture}
            blur={[300, 100]}
            resolution={1024}
            mixBlur={1.2}
            mixStrength={2.5}
            roughness={0.2}
            metalness={0.8}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#151515"
            mirror={0.7}
          />
        ) : (
          <meshStandardMaterial
            map={groundTexture}
            roughness={0.95}
            metalness={0.05}
            color="#2a2a2a"
          />
        )}
      </mesh>
      
      {hologramMode && (
        <Grid 
          position={[0, -0.09, 0]} 
          args={[2000, 2000]} 
          cellSize={10} 
          cellThickness={1} 
          cellColor="#00e5ff" 
          sectionSize={100} 
          sectionThickness={1.5} 
          sectionColor="#00e5ff" 
          fadeDistance={600} 
          fadeStrength={1} 
        />
      )}
    </group>
  );
}
