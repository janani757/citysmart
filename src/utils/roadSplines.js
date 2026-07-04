/* ═══════════════════════════════════════════════════════════════
   roadSplines.js — Driveable road paths for Connaught Place
   ~80 CatmullRomCurve3 splines covering 3 rings, 8 radials,
   and connector turns. LEFT-HAND driving (India).
   ═══════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import {
  INNER_CIRCLE_RADIUS,
  MIDDLE_CIRCLE_RADIUS,
  OUTER_CIRCLE_RADIUS,
  NUM_RADIAL_ROADS,
} from '../config/constants.js';

const LANE_OFFSET = 4;           // lateral offset from road centerline (meters)
const VEHICLE_Y = 0.3;           // vehicle height above ground
const ARC_POINTS = 12;           // control points per ring arc segment
const RADIAL_POINTS = 6;         // control points per radial segment
const CONNECTOR_POINTS = 5;      // control points for turning connectors

// 8 radial angles in radians (0°, 45°, 90° … 315°)
const RADIAL_ANGLES = [];
for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
  RADIAL_ANGLES.push((i * Math.PI * 2) / NUM_RADIAL_ROADS);
}

const RING_DEFS = [
  { name: 'inner',  radius: INNER_CIRCLE_RADIUS },
  { name: 'middle', radius: MIDDLE_CIRCLE_RADIUS },
  { name: 'outer',  radius: OUTER_CIRCLE_RADIUS },
];

/* ── helpers ─────────────────────────────────────────────────── */

/** XZ position on a circle of given radius at given angle */
function circlePoint(angle, radius, y = VEHICLE_Y) {
  return new THREE.Vector3(
    Math.cos(angle) * radius,
    y,
    Math.sin(angle) * radius,
  );
}

/**
 * Build an arc of control points between startAngle and endAngle
 * at a given radius, with a lateral offset (positive = outward).
 *
 * LEFT-HAND driving convention:
 *   CW lane  → vehicles travelling clockwise  → offset outward (+)
 *   CCW lane → vehicles travelling counter-CW  → offset inward  (−)
 */
function buildArcPoints(startAngle, endAngle, baseRadius, lateralOffset, numPts) {
  const r = baseRadius + lateralOffset;
  const pts = [];
  for (let i = 0; i < numPts; i++) {
    const frac = i / (numPts - 1);
    const a = startAngle + (endAngle - startAngle) * frac;
    pts.push(circlePoint(a, r));
  }
  return pts;
}

/** Build straight-line control points between two radii along a radial angle */
function buildRadialPoints(angle, rStart, rEnd, lateralOffset, numPts) {
  // Lateral offset is perpendicular to the radial direction.
  // Perpendicular in XZ: rotate angle by +90° → (−sin, cos)
  const perpX = -Math.sin(angle) * lateralOffset;
  const perpZ =  Math.cos(angle) * lateralOffset;
  const pts = [];
  for (let i = 0; i < numPts; i++) {
    const frac = i / (numPts - 1);
    const r = rStart + (rEnd - rStart) * frac;
    pts.push(new THREE.Vector3(
      Math.cos(angle) * r + perpX,
      VEHICLE_Y,
      Math.sin(angle) * r + perpZ,
    ));
  }
  return pts;
}

/** Create a spline record from an array of Vector3 control points */
function makeSpline(points, direction, ring, signalGroup) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.3);
  const length = curve.getLength();
  return { curve, direction, ring, signalGroup, length };
}

/* ═══════════════════════════════════════════════════════════════
   Main generator
   ═══════════════════════════════════════════════════════════════ */

export function generateRoadSplines() {
  const splines = [];
  let signalGroupCounter = 0;

  /* ────────────────────────────────────────────────────────────
     1.  RING ROAD ARCS
     For each ring, between every pair of adjacent radials:
       • CW lane  (outer offset, angle increasing)
       • CCW lane (inner offset, angle decreasing)
     ──────────────────────────────────────────────────────────── */
  for (const ringDef of RING_DEFS) {
    for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
      const a0 = RADIAL_ANGLES[i];
      const a1 = RADIAL_ANGLES[(i + 1) % NUM_RADIAL_ROADS];
      // Ensure we always go the short way around (a1 > a0)
      const endAngle = a1 <= a0 ? a1 + Math.PI * 2 : a1;

      const sg = signalGroupCounter % 16;

      // CW lane — left-hand driving means CW traffic uses the OUTER lane
      const cwPts = buildArcPoints(a0, endAngle, ringDef.radius, LANE_OFFSET, ARC_POINTS);
      splines.push(makeSpline(cwPts, 'cw', ringDef.name, sg));

      // CCW lane — inner lane, reverse direction
      const ccwPts = buildArcPoints(endAngle, a0, ringDef.radius, -LANE_OFFSET, ARC_POINTS);
      splines.push(makeSpline(ccwPts, 'ccw', ringDef.name, sg));

      signalGroupCounter++;
    }
  }

  /* ────────────────────────────────────────────────────────────
     2.  RADIAL ROAD SEGMENTS
     Each radial is split into 3 segments between the rings:
       • inner→middle, middle→outer, outer→beyond (r + 80m)
     Each segment has inbound (toward center) and outbound lanes
     with lateral offsets perpendicular to the radial direction.
     
     LEFT-HAND DRIVING on radials:
       Standing on the road looking outward (away from center):
       • Outbound traffic (away from center) on the LEFT side → offset = -LANE_OFFSET
       • Inbound traffic  (toward center)   on the RIGHT side → offset = +LANE_OFFSET
     ──────────────────────────────────────────────────────────── */
  const radialSegments = [
    { rStart: INNER_CIRCLE_RADIUS,  rEnd: MIDDLE_CIRCLE_RADIUS },
    { rStart: MIDDLE_CIRCLE_RADIUS, rEnd: OUTER_CIRCLE_RADIUS },
    { rStart: OUTER_CIRCLE_RADIUS,  rEnd: OUTER_CIRCLE_RADIUS + 80 },
  ];

  for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
    const angle = RADIAL_ANGLES[i];
    const sg = i; // signal group matches the radial index (0–7)

    for (const seg of radialSegments) {
      // Outbound — away from center (rStart → rEnd)
      const outPts = buildRadialPoints(angle, seg.rStart, seg.rEnd, -LANE_OFFSET, RADIAL_POINTS);
      splines.push(makeSpline(outPts, 'out', 'radial', sg));

      // Inbound — toward center (rEnd → rStart)
      const inPts = buildRadialPoints(angle, seg.rEnd, seg.rStart, LANE_OFFSET, RADIAL_POINTS);
      splines.push(makeSpline(inPts, 'in', 'radial', sg));
    }
  }

  /* ────────────────────────────────────────────────────────────
     3.  CONNECTOR / TURNING SPLINES
     At each radial-ring intersection, create short curved
     connectors that let vehicles turn from ring → radial and
     radial → ring. We create connectors at the middle ring
     (most important intersection) for all 8 radials.
     Each radial gets 2 connectors:
       • CW ring → outbound radial (left turn)
       • Inbound radial → CW ring  (merge)
     ──────────────────────────────────────────────────────────── */
  const connectorRing = MIDDLE_CIRCLE_RADIUS;
  for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
    const angle = RADIAL_ANGLES[i];
    const sg = i;

    // Connector: CW ring → outbound radial
    // Start: on CW ring lane slightly before the intersection
    // End:   on outbound radial lane slightly after the intersection
    {
      const preAngle = angle - 0.04; // slightly before
      const startPt = circlePoint(preAngle, connectorRing + LANE_OFFSET);
      const midPt1 = circlePoint(angle, connectorRing + LANE_OFFSET * 0.5);
      const ctrlPt = new THREE.Vector3(
        Math.cos(angle) * (connectorRing + 8),
        VEHICLE_Y,
        Math.sin(angle) * (connectorRing + 8),
      );
      const perpX = -Math.sin(angle) * (-LANE_OFFSET);
      const perpZ =  Math.cos(angle) * (-LANE_OFFSET);
      const midPt2 = new THREE.Vector3(
        Math.cos(angle) * (connectorRing + 15) + perpX,
        VEHICLE_Y,
        Math.sin(angle) * (connectorRing + 15) + perpZ,
      );
      const endPt = new THREE.Vector3(
        Math.cos(angle) * (connectorRing + 25) + perpX,
        VEHICLE_Y,
        Math.sin(angle) * (connectorRing + 25) + perpZ,
      );
      splines.push(makeSpline([startPt, midPt1, ctrlPt, midPt2, endPt], 'out', 'connector', sg));
    }

    // Connector: inbound radial → CW ring
    {
      const perpX = -Math.sin(angle) * LANE_OFFSET;
      const perpZ =  Math.cos(angle) * LANE_OFFSET;
      const startPt = new THREE.Vector3(
        Math.cos(angle) * (connectorRing + 25) + perpX,
        VEHICLE_Y,
        Math.sin(angle) * (connectorRing + 25) + perpZ,
      );
      const midPt1 = new THREE.Vector3(
        Math.cos(angle) * (connectorRing + 12) + perpX,
        VEHICLE_Y,
        Math.sin(angle) * (connectorRing + 12) + perpZ,
      );
      const ctrlPt = new THREE.Vector3(
        Math.cos(angle) * (connectorRing + 5),
        VEHICLE_Y,
        Math.sin(angle) * (connectorRing + 5),
      );
      const postAngle = angle + 0.04;
      const midPt2 = circlePoint(angle, connectorRing + LANE_OFFSET * 0.5);
      const endPt = circlePoint(postAngle, connectorRing + LANE_OFFSET);
      splines.push(makeSpline([startPt, midPt1, ctrlPt, midPt2, endPt], 'cw', 'connector', sg));
    }
  }

  // Log spline count for debugging
  if (typeof window !== 'undefined') {
    console.log(`[roadSplines] Generated ${splines.length} splines`);
  }

  return splines;
}

export default generateRoadSplines;
