// Numbers the generated diagrams need. Each one comes from FACTS.md (library: outcomes/final-demo-video/FACTS.md);
// the heading in the comment is the section it is in. Nothing marked PENDING there may be added here.

export const FACTS = {
  // 02 IP cameras
  cameras: 3,
  mainStream: '2560×1440',
  mainFps: 20,
  subStream: '800×448',
  detectFps: 10, // system diagram (gecko-swimlanes.html): "detects motion at 10 fps"
  segmentSeconds: 2,
  ringSeconds: 60,

  // End-to-end: the one event traced through the system
  eventId: '20261209-202929-28e833',
  eventLane: '01',
  eventPreRoll: 4.962,
  shaHead: '4980b030',
  shaTail: 'bf74a',

  // 03 Thermal camera
  /** Array read time in ms: before and after raising the I²C clock, and the cycle it has to fit in. */
  thermalRead: {before: 489, after: [157, 162], cycle: 250},
  thermalGrid: {cols: 32, rows: 24, values: 768},
} as const;
