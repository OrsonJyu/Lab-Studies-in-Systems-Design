import {getStaticFiles} from '@remotion/studio';

// Which part of which proxy each shot uses. Times are seconds in the proxy (see public/media/index.json and sheets/).
// Proxies are built by scripts/prepare_media.py and are not in git; a missing file renders as a SHOT NEEDED card.
//
// Rules check.ts enforces:
// - The router carries a sticky note with the network name and key. The three raw clips that show it are used only
//   as their "-masked" proxies, where the note is boxed out in every frame.
// - Every clip in the library's "Video clips raw" folder is used at least once.
// - Another team's pages and data are never shown.
// - Every file named here exists in public/media.
//
// Not used on purpose:
// - a5-server.mp4 0–22 s: the old Chinese console.
// - screens/thermal-live.mp4 as a page: its labels are Chinese. Only the heatmap itself is cropped out of it.

/** `zoom` and `origin` show only part of the frame, enlarged (CSS transform-origin says which part). */
export type Shot = {src: string; from: number; to: number; rate?: number; still?: boolean; zoom?: number; origin?: string};

const shot = (src: string, from: number, to: number, rate?: number): Shot => ({src: `media/${src}`, from, to, rate});
/** One frame held as a still, for clips whose steady part is too short to play. */
const still = (src: string, at: number): Shot => ({src: `media/${src}`, from: at, to: at + 1, still: true});

export const SHOTS = {
  // Hand motion is at 4.962 s; the ruler take starts with the pre-roll already running.
  nightHandRuler: shot('night-hand-19khz.mp4', 3, 6.1),
  nightHandAfter: shot('night-hand-19khz.mp4', 4.5, 9),
  nightHandTrace: shot('night-hand-19khz.mp4', 0, 14.4),
  // The room light comes on at 23.5 s (index.json, day_night_transition); the picture settles again by 24.9 s.
  // Played at about two-thirds speed in its 10 s slot, the switch falls 6 s in, just after the result caption starts.
  nightLightSwitch: shot('night-hand-19khz.mp4', 19.6, 26.1),
  thermalHandOpen: shot('raw-thermal-hand.mp4', 5.9, 8.5),
  thermalHand: shot('raw-thermal-hand.mp4', 5.4, 9.9),
  rockOpen: shot('raw-rock-router-hdd-masked.mp4', 0.4, 4.2),
  rock: shot('raw-rock-router-hdd-masked.mp4', 4.0, 9.2),
  diskDock: still('raw-rock-router-hdd-masked.mp4', 21.6),
  portraitMount: shot('raw-ip-camera-mount-masked.mp4', 0.3, 5.4),
  portraitDuct: shot('raw-camera-wiring.mp4', 8.5, 11.5),
  portraitUnderShelf: shot('raw-undershelf-wiring.mp4', 0.2, 5.8),
  // Only the right half of the frame: the box over the sticky note is on the left and stays out of the picture.
  portraitRouter: {...shot('raw-router-conduit-masked.mp4', 3.8, 8.25), zoom: 2, origin: '100% 62%'},
  ringBuffer: shot('a3-ring-buffer-timeline.mp4', 2, 12),
  toyGeckoRaw: shot('a3-toy-gecko-raw.mp4', 4, 10),
  toyGecko: shot('a3-toy-gecko-box.mp4', 3.4, 13.6),
  handVsToy: shot('a3-hand-vs-toy-gecko.mp4', 4, 12),
  // Sped up so the whole take, up to the count appearing, fits its slot.
  mongoBefore: shot('a5-mongodb.mp4', 46.8, 54.4, 1.45),
  mongoAfter: shot('a5-mongodb.mp4', 57.8, 61.5),
  nodeRedTabs: shot('a5-server.mp4', 26.6, 29.2),
  // Fresh English captures (screens/README.md lists what happens when).
  consoleOpen: shot('screens/camera-console.mp4', 1.2, 7.2),
  consoleCamera1: shot('screens/camera-console.mp4', 8.5, 10.1),
  consoleCamera2: shot('screens/camera-console.mp4', 11.2, 14.5),
  consoleBoard: shot('screens/camera-console.mp4', 17.4, 21.6),
  consoleTimeline: shot('screens/camera-console.mp4', 21.3, 24.4),
  consoleClip: shot('screens/camera-console.mp4', 24.6, 28.2),
  consoleAllClips: shot('screens/camera-console.mp4', 38.6, 41.1),
  thermalLive: shot('screens/thermal-live.mp4', 0.5, 14.5),
  // Evidence for the tests (W2's ev-* proxies).
  // The phone drifts across the laptop here, so the camera pane is not cropped out: the left of the frame, enlarged.
  evFiltering: {...shot('ev-filtering-20261204.mp4', 20.3, 23.3), zoom: 1.6, origin: '0% 45%'},
  evLatency: shot('ev-latency-clock.mp4', 0.5, 8),
  // The left of this one is a blacked-out terminal; show the web view only.
  evHandTest1: {...shot('ev-handtest-1.mp4', 3.5, 12), zoom: 1.35, origin: '100% 30%'},
  evFirstRun: shot('ev-firstrun-grid.mp4', 0, 8),
  // Enlarged a little so the desk clutter beside the laptop stays out.
  evHandOnSite: {...shot('ev-hand-onsite.mp4', 30.5, 37.6), zoom: 1.25, origin: '75% 40%'},
  evToyOnSite: {...shot('ev-toygecko-onsite.mp4', 61, 74), zoom: 1.25, origin: '75% 40%'},
  evUnitTests: shot('ev-unittests.mp4', 0.4, 7.4),
  // The live gecko, 12 Nov, on a desk (not in the enclosure). In this recorder clip the desk is empty at first;
  // the gecko is set down at the right edge about 4 s in and has crawled into view by 8 s.
  // The pre-roll take starts 2.4 s into the clip and runs a little fast, so that both the empty desk and the gecko fit.
  geckoEnter: {...shot('gecko-real/gecko-20261112-edge-entry.mp4', 6.6, 9.8), zoom: 1.3, origin: '75% 100%'},
  geckoPreRoll: shot('gecko-real/gecko-20261112-edge-entry.mp4', 2.4, 9.5, 1.4),
} as const;

/** The heatmap inside screens/thermal-live.mp4, in recording pixels. Nothing else of that page may show. */
export const THERMAL_LIVE_HEATMAP = [316, 238, 725, 541] as const;

/** The heatmap in the playback screenshot (1280 px wide), in its pixels. Everything around it is Chinese labels. */
export const THERMAL_PLAYBACK_HEATMAP = {rect: [96, 0, 718, 478], width: 1280} as const;

/** The CPU temperature line of the console's board strip, in recording pixels. The usage and load figures under it stay out. */
export const CONSOLE_CPU_TEMP = [1130, 108, 520, 86] as const;

/** The terminal text in ev-unittests.mp4, in recording pixels. */
export const UNIT_TESTS_TEXT = [80, 80, 1200, 675] as const;

/**
 * The only part of the Node-RED editor that may show, in recording pixels: the first tabs and the canvas under them.
 * The sidebar on the left and the tabs further right list other teams' flows and people's names.
 */
export const NODE_RED_TABS = [219, 0, 1176, 480] as const;

/** Background colour of each recorded page, shown where a view runs past the recording's edge. */
export const PAGE = {console: '#f9f9fb', terminal: '#1e1e1e'} as const;

export const IMAGES = {
  // From the team's A5 deck (library: outcomes/final-demo-video/owner-material-2026-12-12/figma-a5); copy them into
  // public/media/images under the same names. Not every deck image may be used: see README, "约定".
  wifiSetup: 'media/images/photo-rock-disk-board.jpg',
  wifiFixed: 'media/images/43-compute-storage-layout-2.jpg',
  rockCooling: 'media/images/42-rock-cooling-1.png',
  thermalPlayback: 'media/images/30-thermal-history-playback-1.jpg',
  // The owner's phone photo of the 9 Dec console, cropped to camera01's picture (scripts/prepare_media.py).
  flickerBefore: 'media/images/ev-flicker-before-photo.jpg',
  coverServer: 'media/images/cover-server-codex.png',
  coverCamera: 'media/images/cover-camera-codex.png',
} as const;

let files: Set<string> | undefined;
export const hasMedia = (src: string) => {
  files ??= new Set(getStaticFiles().map((f) => f.name));
  return files.has(src);
};
