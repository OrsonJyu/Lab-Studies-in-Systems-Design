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
  preRollSeconds: 4,
  stillSeconds: 5,

  // System verification: the one event traced end to end
  eventId: '20261209-202929-28e833',
  eventCamera: 'camera01',
  eventLane: '01',
  eventPreRoll: 4.962,
  shaHead: '4980b030',
  shaTail: 'bf74a',

  // System verification: overnight, 9 Dec
  overnight: {duration: '6 h 46 min', cameras: 3, clips: 0, oldRuleClips: 132},
  unitTests: 78,

  // 03 Thermal camera
  thermalGrid: {cols: 32, rows: 24, values: 768},
  thermalHistoryFrames: 61,

  // 04 Shared server
  liveCount: {before: 220313, after: 220329},
  overheatCelsius: 105,
} as const;
