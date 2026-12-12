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

  // System verification: pre-roll of the 9 Dec night hand clip, and of the 12 Dec real-gecko event in the enclosure
  nightPreRoll: 4.962,
  geckoPreRoll: 4.151,

  // 03 Thermal camera
  /** Array read time in ms: before and after raising the I²C clock, and the cycle it has to fit in. */
  thermalRead: {before: 489, after: [157, 162], cycle: 250},
  thermalGrid: {cols: 32, rows: 24, values: 768},
  /** Frames the 3 Dec history query returned. */
  historyFrames: 61,
} as const;
