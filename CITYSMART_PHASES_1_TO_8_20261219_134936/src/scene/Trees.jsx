/* ═══════════════════════════════════════════════════════════════
   Trees.jsx — GLB instanced trees scattered around CP
   ═══════════════════════════════════════════════════════════════ */

import React, { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  CENTRAL_PARK_RADIUS,
  INNER_CIRCLE_RADIUS,
  INNER_ROAD_WIDTH,
  MIDDLE_CIRCLE_RADIUS,
  MIDDLE_ROAD_WIDTH,
  OUTER_CIRCLE_RADIUS,
  OUTER_ROAD_WIDTH,
} from '../config/constants';

const TREE_MODEL_URL = '/models/low_poly_forest_tree_pack.glb';
const TREE_GROUND_Y = 0.05;
const TARGET_TREE_HEIGHT = 9;

const _dummy = new THREE.Object3D();
const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

/* Deterministic pseudo-random number generator */
function createRng(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomTreeScale(rng) {
  return 0.85 + rng() * 0.4;
}

/* Generate tree positions in appropriate locations */
function generateTreePositions(rng) {
  const positions = [];

  // ── Ring inside Central Park edge (≈40 trees) ──
  const parkEdgeR = CENTRAL_PARK_RADIUS - 12;
  for (let i = 0; i < 40; i++) {
    const angle = rng() * Math.PI * 2;
    const r = parkEdgeR - rng() * 20;
    positions.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      scale: randomTreeScale(rng),
      rotY: rng() * Math.PI * 2,
    });
  }

  // ── Central park interior scattered (≈25 trees) ──
  for (let i = 0; i < 25; i++) {
    const angle = rng() * Math.PI * 2;
    const r = 20 + rng() * (parkEdgeR - 30);
    positions.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      scale: randomTreeScale(rng),
      rotY: rng() * Math.PI * 2,
    });
  }

  // ── Inner circle median / sidewalk trees (≈35) ──
  const innerMedianR = INNER_CIRCLE_RADIUS + INNER_ROAD_WIDTH + 3;
  for (let i = 0; i < 35; i++) {
    const angle = rng() * Math.PI * 2;
    const r = innerMedianR + (rng() - 0.5) * 4;
    positions.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      scale: randomTreeScale(rng),
      rotY: rng() * Math.PI * 2,
    });
  }

  // ── Middle circle median trees (≈30) ──
  const middleMedianR = MIDDLE_CIRCLE_RADIUS + MIDDLE_ROAD_WIDTH + 3;
  for (let i = 0; i < 30; i++) {
    const angle = rng() * Math.PI * 2;
    const r = middleMedianR + (rng() - 0.5) * 4;
    positions.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      scale: randomTreeScale(rng),
      rotY: rng() * Math.PI * 2,
    });
  }

  // ── Outer circle median trees (≈35) ──
  const outerMedianR = OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH + 5;
  for (let i = 0; i < 35; i++) {
    const angle = rng() * Math.PI * 2;
    const r = outerMedianR + (rng() - 0.5) * 5;
    positions.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      scale: randomTreeScale(rng),
      rotY: rng() * Math.PI * 2,
    });
  }

  // ── Clusters near buildings (≈35) ──
  for (let i = 0; i < 35; i++) {
    const angle = rng() * Math.PI * 2;
    const zone = rng();
    const r = zone < 0.5
      ? 253 + rng() * 7
      : 370 + rng() * 15;

    positions.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      scale: randomTreeScale(rng),
      rotY: rng() * Math.PI * 2,
    });
  }

  return positions;
}

function findTreeSourceNodes(scene) {
  scene.updateWorldMatrix(true, true);

  const branchNodes = [];
  const trunkNodes = [];

  scene.traverse((child) => {
    const name = child.name.toLowerCase();
    if (!child.children?.length && !child.isMesh) return;

    if (name.includes('tree_branches_01') && !name.includes('background')) {
      branchNodes.push(child);
    }

    if (name.includes('tree_trunk_01') && !name.includes('background')) {
      trunkNodes.push(child);
    }
  });

  const branchNode = branchNodes
    .sort((a, b) => Math.abs(getObjectCenterX(a) + 24.1) - Math.abs(getObjectCenterX(b) + 24.1))[0];
  const trunkNode = trunkNodes
    .sort((a, b) => Math.abs(getObjectCenterX(a) + 24.1) - Math.abs(getObjectCenterX(b) + 24.1))[0];

  if (!branchNode || !trunkNode) {
    throw new Error(`Could not find tree branch/trunk nodes in ${TREE_MODEL_URL}`);
  }

  return [branchNode, trunkNode];
}

function getObjectCenterX(object) {
  _box.setFromObject(object);
  _box.getCenter(_center);
  return _center.x;
}

function makeMaterial(sourceMaterial, role) {
  const material = sourceMaterial?.isMaterial
    ? sourceMaterial.clone()
    : new THREE.MeshStandardMaterial({
      color: role === 'trunk' ? '#6b4226' : '#3a7a3a',
      roughness: 0.85,
      metalness: 0.02,
    });

  if (material.map) {
    material.map.colorSpace = THREE.SRGBColorSpace;
  }

  material.roughness = material.roughness ?? 0.85;
  material.metalness = material.metalness ?? 0.02;
  material.needsUpdate = true;
  return material;
}

function buildTreeModel(scene) {
  const sourceNodes = findTreeSourceNodes(scene);
  const sourceBox = new THREE.Box3();

  for (const node of sourceNodes) {
    sourceBox.union(new THREE.Box3().setFromObject(node));
  }

  sourceBox.getSize(_size);
  sourceBox.getCenter(_center);

  const normalizeMatrix = new THREE.Matrix4().makeTranslation(
    -_center.x,
    -sourceBox.min.y,
    -_center.z,
  );

  const parts = [];
  for (const sourceNode of sourceNodes) {
    const role = sourceNode.name.toLowerCase().includes('trunk') ? 'trunk' : 'branches';

    sourceNode.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;

      child.castShadow = true;
      child.receiveShadow = true;

      const geometry = child.geometry.clone();
      geometry.applyMatrix4(child.matrixWorld);
      geometry.applyMatrix4(normalizeMatrix);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      parts.push({
        role,
        geometry,
        material: makeMaterial(Array.isArray(child.material) ? child.material[0] : child.material, role),
      });
    });
  }

  return {
    parts,
    baseScale: TARGET_TREE_HEIGHT / Math.max(_size.y, 0.001),
  };
}

export default function Trees() {
  const { scene } = useGLTF(TREE_MODEL_URL);
  const treeModel = useMemo(() => buildTreeModel(scene), [scene]);
  const instancedRefs = useRef([]);

  const treeData = useMemo(() => {
    const rng = createRng(777);
    return generateTreePositions(rng);
  }, []);

  const count = treeData.length;

  if (instancedRefs.current.length !== treeModel.parts.length) {
    instancedRefs.current = new Array(treeModel.parts.length).fill(null);
  }

  useEffect(() => {
    for (const mesh of instancedRefs.current) {
      if (!mesh) continue;

      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);

      for (let i = 0; i < count; i++) {
        const t = treeData[i];
        const s = treeModel.baseScale * t.scale;

        _dummy.position.set(t.x, TREE_GROUND_Y, t.z);
        _dummy.rotation.set(0, t.rotY, 0);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }

      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [count, treeData, treeModel]);

  return (
    <group name="trees">
      {treeModel.parts.map((part, idx) => (
        <instancedMesh
          key={`${part.role}-${idx}`}
          ref={(el) => { instancedRefs.current[idx] = el; }}
          args={[part.geometry, part.material, count]}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}

useGLTF.preload(TREE_MODEL_URL);
