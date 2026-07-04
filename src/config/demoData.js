/* ═══════════════════════════════════════════════════════════════
   Demo / fallback traffic data — used when TomTom key is missing
   or any fetch fails. Mimics the TomTom flowSegmentData shape.
   ═══════════════════════════════════════════════════════════════ */

const DEMO_DATA = {
  currentSpeed: 22,           // km/h — typical CP congestion
  freeFlowSpeed: 45,          // km/h — late-night free flow
  currentTravelTime: 164,     // seconds to traverse segment
  freeFlowTravelTime: 80,     // seconds at free flow
  confidence: 0.85,
  roadClosure: false,
  frc: 'FRC3',                // functional road class
};

export default DEMO_DATA;
