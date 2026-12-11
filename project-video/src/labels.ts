import {FACTS} from './facts';

// Words inside the generated diagrams and on footage labels that copy.json does not carry.
// The system map is redrawn from outcomes/software-infrastructure/gecko-swimlanes.html.

export const MODULE_SHORT = {hardware: 'Hardware', camera: 'IP cameras', thermal: 'Thermal', server: 'Server'} as const;

export const MAP = {
  lanes: [
    ['Devices', 'team LAN'],
    ['ROCK services', 'Python · systemd'],
    ['Node-RED', 'Docker'],
    ['Storage', 'disk · MongoDB'],
    ['People', 'browsers'],
  ],
  columns: {cam: 'Cameras', th: 'Thermal', hd: 'Hiding · partner', ops: 'Server care'},
  db: ['MongoDB · sd5531', 'one database, all teams'],
  chips: ['camera_events', 'thermal_frames', 'hiding_events'],
} as const;

export const PIPELINE = {
  camera: ['IP camera', `1 of ${FACTS.cameras}`],
  sub: `SUB · ${FACTS.subStream}`,
  main: `MAIN · ${FACTS.mainStream} · ${FACTS.mainFps} fps`,
  detect: ['Motion detection', `${FACTS.detectFps} fps`],
  ring: [`${FACTS.ringSeconds} s ring in RAM`, `${FACTS.segmentSeconds} s segments`],
  motion: 'motion',
  zones: [`${FACTS.preRollSeconds} s before`, 'motion', `${FACTS.stillSeconds} s still`],
  saved: 'MP4 + JSON',
} as const;

export const FLICKER = ['PWM flicker', 'After smoothing'] as const;

export const THERMAL_PATH = {
  sensor: ['MLX90642', `${FACTS.thermalGrid.cols} × ${FACTS.thermalGrid.rows} = ${FACTS.thermalGrid.values} values`],
  nodes: ['ESP32-C3', 'Node-RED', 'MongoDB'],
  edges: ['WebSocket', 'selected frames'],
  browser: 'Live heatmap in the browser',
  pip: 'Live heatmap',
} as const;

export const HARDWARE = {
  portraits: ['IP camera mount', 'Cable duct', 'Terminal wiring'],
  wifi: {disk: 'Disk', router: 'Router', distance: '1–2 m'},
} as const;

export const TRACE = {
  steps: ['Clip', 'Timeline', 'camera_events'],
  lane: `lane ${FACTS.eventLane}`,
  preRoll: `pre-roll ${FACTS.eventPreRoll} s`,
} as const;

export const OVERNIGHT = {cameras: `${FACTS.overnight.cameras} cameras`, empty: 'Empty enclosure'} as const;
export const OPEN_ISSUES = 'Still open';
export const SHOT_NEEDED = 'Shot needed';
