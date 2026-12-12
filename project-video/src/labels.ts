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
} as const;

/** The Wi-Fi link test, drawn: what failed, what is suspected, and where the disk went (FACTS.md, interference test). */
export const WIFI = {
  wifi: ['2.4 GHz Wi-Fi', 'kept dropping'],
  wired: ['Wired links', 'kept working'],
  disk: ['USB 3.0 disk', 'noise near 2.4 GHz'],
  suspected: 'Suspected · not yet confirmed',
  devices: {router: 'Router', rock: 'ROCK', disk: 'Disk'},
  shelves: ['Shelf above', 'Lowest shelf'],
  stages: ['Before', 'After'],
} as const;

/** The side-by-side shot of the 12 Dec event: who filmed what, the shared clock, and its two callouts. */
export const SPLIT = {
  phone: {device: 'Phone', enclosure: 'enclosure', laptop: 'filming the laptop'},
  laptop: 'Laptop · console',
  clock: 'ROCK time',
  motion: 'Motion detected',
  saved: 'Clip saved',
} as const;

/** Small tags on evidence clips: what stage of a before-and-after the viewer is looking at. */
export const THERMAL_READ = {before: '100 kHz I²C', after: '400 kHz I²C', cycle: `${FACTS.thermalRead.cycle} ms cycle`, unit: 'ms'} as const;

export const EVIDENCE = {setup: '10 Dec', fixed: '11 Dec', thermalLive: 'live · 12 Dec', playback: '11 Dec 17:20–17:25 · 205 frames · 4×', flickerBefore: '9 Dec · before the 19 kHz fix · photo of screen', after: 'After the fix · 19 kHz', realGecko: 'Real gecko · enclosure · 12 Dec', geckoPhoto: '12 Dec · real gecko in the enclosure', incomplete: 'Marked incomplete: recorder stopped 13:07:30', backupDaily: '12 Dec · daily 04:00 backup', cooling: 'Heatsink and fan'} as const;

/** Read-only output from the ROCK, 12 Dec, about 10:50 HKT (FACTS.md, System verification). Shown exactly as captured. */
export const BACKUP_TIMER = [
  '$ systemctl list-timers --all sd5531-backup.timer',
  'NEXT  Sun 2026-12-13 04:00:00 HKT    LAST  Sat 2026-12-12 04:00:00 HKT    UNIT  sd5531-backup.timer',
  '$ systemctl show -p Result,ExecMainStatus sd5531-backup.service',
  'Result=success',
  'ExecMainStatus=0',
] as const;

export const OPEN_ISSUES = 'Still open';
export const SHOT_NEEDED = 'Shot needed';
