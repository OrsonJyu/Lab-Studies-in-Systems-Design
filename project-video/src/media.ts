import {getStaticFiles} from '@remotion/studio';

// Which part of which proxy each shot uses. Times are seconds in the proxy (see public/media/index.json and sheets/).
// Proxies are built by scripts/prepare_media.py and are not in git; a missing file renders as a SHOT NEEDED card.
//
// Not used on purpose:
// - raw-rock-router-hdd.mp4 14–19 s, raw-ip-camera-mount.mp4 17–21 s, raw-router-conduit.mp4 0–10 s:
//   sticky notes on the router show the network name and key.
// - a5-server.mp4 0–22 s: the old Chinese console.
// - screens/thermal-live.mp4 as a page: its labels are Chinese. Only the heatmap itself is cropped out of it.

export type Shot = {src: string; from: number; to: number; rate?: number; still?: boolean};

const shot = (src: string, from: number, to: number, rate?: number): Shot => ({src: `media/${src}`, from, to, rate});
/** One frame held as a still, for clips whose steady part is too short to play. */
const still = (src: string, at: number): Shot => ({src: `media/${src}`, from: at, to: at + 1, still: true});

export const SHOTS = {
  nightHand: shot('night-hand-19khz.mp4', 0.5, 3.2),
  nightHandRuler: shot('night-hand-19khz.mp4', 0, 7.2),
  nightHandTrace: shot('night-hand-19khz.mp4', 0, 14.4),
  thermalHandOpen: shot('raw-thermal-hand.mp4', 5.9, 8.5),
  thermalHand: shot('raw-thermal-hand.mp4', 5.4, 9.9),
  rockOpen: shot('raw-rock-router-hdd.mp4', 0.4, 4.2),
  rock: shot('raw-rock-router-hdd.mp4', 4.0, 9.2),
  rockCooling: shot('raw-rock-router-hdd.mp4', 0.6, 12.2),
  diskDock: still('raw-rock-router-hdd.mp4', 21.6),
  portraitMount: shot('raw-ip-camera-mount.mp4', 0.3, 5.4),
  portraitDuct: shot('raw-camera-wiring.mp4', 8.5, 11.5),
  portraitTerminals: still('raw-camera-wiring.mp4', 21.2),
  toyGecko: shot('a3-toy-gecko-box.mp4', 3.4, 13.6),
  mongoBefore: shot('a5-mongodb.mp4', 46.8, 54.4),
  mongoAfter: shot('a5-mongodb.mp4', 57.8, 61.5),
  nodeRedTabs: shot('a5-server.mp4', 26.6, 29.2),
  nodeRedFlow: shot('a5-server.mp4', 74.0, 77.2),
  hidingHistory: shot('a5-hiding.mp4', 30.5, 35.8),
  // Fresh English captures (screens/README.md lists what happens when).
  consoleOpen: shot('screens/camera-console.mp4', 1.2, 7.2),
  consoleCamera1: shot('screens/camera-console.mp4', 8.5, 10.1),
  consoleCamera2: shot('screens/camera-console.mp4', 11.2, 14.5),
  consoleCamera3: shot('screens/camera-console.mp4', 16.3, 21.6),
  consoleTimeline: shot('screens/camera-console.mp4', 21.3, 24.4),
  consoleClip: shot('screens/camera-console.mp4', 24.6, 28.2),
  consoleAllClips: shot('screens/camera-console.mp4', 38.6, 41.1),
  hidingPage: shot('screens/hiding-habitat.mp4', 0.5, 14.6, 2),
  thermalLive: shot('screens/thermal-live.mp4', 0.5, 14.5),
} as const;

/** The heatmap inside screens/thermal-live.mp4, in recording pixels. Nothing else of that page may show. */
export const THERMAL_LIVE_HEATMAP = [316, 238, 725, 541] as const;

/** Background colour of each recorded page, shown where a view runs past the recording's edge. */
export const PAGE = {console: '#f9f9fb', hiding: '#f5f4f7', terminal: '#1e1e1e', nodeRed: '#f0f0f0'} as const;

export const IMAGES = {
  coverServer: 'media/images/cover-server-codex.png',
  coverCamera: 'media/images/cover-camera-codex.png',
  flicker: 'media/images/ai_flicker_bands.png',
} as const;

export const MUSIC = 'media/music-placeholder.wav';

let files: Set<string> | undefined;
export const hasMedia = (src: string) => {
  files ??= new Set(getStaticFiles().map((f) => f.name));
  return files.has(src);
};
