import {FACTS} from './facts';

// Words inside the generated diagrams and on footage labels that copy.json does not carry.
// The system map is redrawn from outcomes/software-infrastructure/gecko-swimlanes.html.

export const MODULE_SHORT = {hardware: 'Hardware', camera: 'IP cameras', thermal: 'Thermal', server: 'Server', 'end-to-end': 'End-to-end'} as const;
/** The chapters that are a place on the system map. */
export const MODULES = ['hardware', 'camera', 'thermal', 'server'] as const;

export const AGENDA_HEADINGS = {film: 'In this film', function: 'How it works', test: 'Tests'} as const;

export const MAP = {
  lanes: [
    ['Devices', 'team LAN'],
    ['ROCK services', 'Python · systemd'],
    ['Node-RED', 'Docker'],
    ['Storage', 'disk · MongoDB'],
    ['People', 'browsers'],
  ],
  columns: {cam: 'Cameras', th: 'Thermal', others: 'Other teams', ops: 'Server care'},
  others: 'same Node-RED',
  db: ['MongoDB · sd5531', 'in Docker'],
  chips: ['camera_events', 'thermal_frames'],
} as const;

export const PIPELINE = {
  camera: ['IP camera', `1 of ${FACTS.cameras}`],
  sub: `SUB · ${FACTS.subStream}`,
  main: `MAIN · ${FACTS.mainStream} · ${FACTS.mainFps} fps`,
  detect: ['Motion detection', `${FACTS.detectFps} fps`],
  ring: [`${FACTS.ringSeconds} s ring in RAM`, `${FACTS.segmentSeconds} s segments`],
} as const;

export const THERMAL_PATH = {
  sensor: ['MLX90642', `${FACTS.thermalGrid.cols} × ${FACTS.thermalGrid.rows} = ${FACTS.thermalGrid.values} values`],
  nodes: ['ESP32-C3', 'Node-RED', 'MongoDB'],
  edges: ['WebSocket', 'selected frames'],
  browser: 'Live heatmap in the browser',
  pip: 'Live heatmap',
} as const;

export const HARDWARE = {portraits: ['IP camera mount', 'Cable duct', 'Under-shelf wiring']} as const;

/** Small tags on evidence clips: what stage of a before-and-after the viewer is looking at. */
export const THERMAL_READ = {before: '100 kHz I²C', after: '400 kHz I²C', cycle: `${FACTS.thermalRead.cycle} ms cycle`, unit: 'ms'} as const;

export const EVIDENCE = {setup: '10 Dec', fixed: '11 Dec', early4Dec: '4 Dec · early build', playback: '10 Dec · playback at 4×', after: 'After the fix · 19 kHz', raw: 'Raw clip', tracked: 'Tracking replay', cooling: 'Heatsink and fan', strip: 'Console · CPU temperature'} as const;

export const TRACE = {steps: ['Clip', 'Timeline', 'camera_events']} as const;

export const OPEN_ISSUES = 'Still open';
export const SHOT_NEEDED = 'Shot needed';
