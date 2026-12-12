import {getStaticFiles} from '@remotion/studio';

// Which part of which proxy each shot uses. Times are seconds in the proxy (see public/media/index.json and sheets/).
// Proxies are built by scripts/prepare_media.py and are not in git; a missing file renders as a SHOT NEEDED card.
//
// Rules check.ts enforces:
// - The router carries a sticky note with the network name and key. Clips that show it are used only as their
//   "-masked" proxies, where the note is boxed out in every frame.
// - Everything in public/media/index.json is either used here or listed in DROPPED, with the reason.
// - Another team's pages and data are never shown.
// - Every file named here exists in public/media.
//
// Used only in part: a5-server.mp4 from 26 s (before that it shows the old Chinese console).

/** `zoom` and `origin` show only part of the frame, enlarged (CSS transform-origin says which part). */
export type Shot = {src: string; from: number; to: number; rate?: number; still?: boolean; zoom?: number; origin?: string};

const shot = (src: string, from: number, to: number, rate?: number): Shot => ({src: `media/${src}`, from, to, rate});
/** One frame held as a still, for clips whose steady part is too short to play. */
const still = (src: string, at: number): Shot => ({src: `media/${src}`, from: at, to: at + 1, still: true});

export const SHOTS = {
  // Hand motion is at 4.962 s; the ruler take starts with the pre-roll already running.
  nightHandRuler: shot('night-hand-19khz.mp4', 1.6, 7.1),
  nightHandAfter: shot('night-hand-19khz.mp4', 4.5, 9.6),
  // The room light comes on at 23.5 s (index.json, day_night_transition); the picture settles again by 24.9 s.
  // The take starts just after the light went off (the picture is black from 15.0 to 16.2 s), so the switch falls 7.5 s in.
  nightLightSwitch: shot('night-hand-19khz.mp4', 16.0, 26.1),
  thermalHandOpen: shot('raw-thermal-hand.mp4', 5.9, 8.5),
  thermalHand: shot('raw-thermal-hand.mp4', 5.4, 10.0),
  rockOpen: shot('raw-rock-router-hdd-masked.mp4', 0.4, 4.2),
  rock: shot('raw-rock-router-hdd-masked.mp4', 4.0, 10.4),
  // One frame of the owner's 12 Dec pan over the rack: the disk dock on the lowest shelf. The pan is steady for only
  // 1.5 s here and no mask box is in frame (the router's label is boxed out before 4.3 s and from 9 s).
  rackStill: still('ev-rack-pan-20261212.mp4', 5.9),
  toyGecko: shot('a3-toy-gecko-box.mp4', 3.4, 13.6),
  handVsToy: shot('a3-hand-vs-toy-gecko.mp4', 4, 13.3),
  // The count appears 4.7 s into this take.
  mongoBefore: shot('a5-mongodb.mp4', 46.8, 54.4, 1.1),
  mongoAfter: shot('a5-mongodb.mp4', 57.8, 61.5),
  nodeRedTabs: shot('a5-server.mp4', 26.6, 29.2),
  // The English console, recorded 11 Dec (screens/README.md lists what happens when).
  consoleOpen: shot('screens/camera-console.mp4', 1.0, 7.4),
  consoleTimeline: shot('screens/camera-console.mp4', 17.4, 23.9),
  consoleClip: shot('screens/camera-console.mp4', 24.8, 31.2),
  // The thermal pages as recorded on 12 Dec. Their labels are Chinese; the owner accepted that for these two clips only.
  thermalLivePage: shot('ev-thermal-live-page.mp4', 0.5, 14.5),
  thermalHistoryPage: shot('ev-thermal-history-4x.mp4', 1, 15),
  // Evidence for the tests (W2's ev-* proxies).
  evLatency: shot('ev-latency-clock.mp4', 0.5, 9.0),
  evFirstRun: shot('ev-firstrun-grid.mp4', 0, 8),
  evUnitTests: shot('ev-unittests.mp4', 0.4, 7.4),
  // The real gecko in the enclosure, 12 Dec: the owner's phone take. A range with no mask box in frame; enlarged so the
  // wall sign behind the enclosure (it has Chinese on it) stays out.
  geckoRail: {...shot('ev-gecko-enclosure-20261212.mp4', 21.1, 24.2), zoom: 1.5, origin: '60% 85%'},
  // The same take, pointed at the laptop: enlarged to the console under the box that covers the browser's top bar.
  geckoConsole: {...shot('ev-gecko-enclosure-20261212.mp4', 43.5, 48), zoom: 2.4, origin: '40% 48%'},
  // The popup's clip starts playing at 70.95 s, as the crossfade into this shot ends.
  geckoPopup: {...shot('ev-gecko-enclosure-20261212.mp4', 70.55, 76.8), zoom: 2, origin: '65% 61%'},
  // The recorder's own clip of that event, 20261212-130652-8f679b. First motion is logged 4.151 s in.
  geckoEvent: shot('gecko-real/gecko-enclosure-event-20261212.mp4', 0, 8.4),
  mongoEvent: shot('ev-mongodb-gecko-event.mp4', 0, 6),
} as const;

/** The part of the live thermal page that has anything on it, in recording pixels. */
export const THERMAL_LIVE_PAGE = [0, 0, 1920, 880] as const;

/** W2's MongoDB query card (ev-mongodb-gecko-event.mp4): the part with text on it, in recording pixels. */
export const MONGO_EVENT_TEXT = [80, 70, 1300, 740] as const;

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
  // The owner's phone photo of the 9 Dec console, cropped to camera01's picture (scripts/prepare_media.py).
  flickerBefore: 'media/images/ev-flicker-before-photo.jpg',
  coverServer: 'media/images/cover-server-codex.png',
  // The owner's photo, 12 Dec. The glass reflects a person above the gecko; only the lower part is shown (Ending.tsx).
  geckoPhoto: 'media/images/gecko-in-enclosure-20261212-photo.jpg',
} as const;

/**
 * Proxies and photos the film leaves out on purpose, and why (owner, v4: weak footage is dropped). check.ts fails when
 * something in public/media/index.json is neither used above nor listed here.
 */
export const DROPPED = {
  'raw-camera-wiring.mp4': 'portrait phone clip; was one of four small cards',
  'raw-undershelf-wiring.mp4': 'portrait phone clip; was one of four small cards',
  'raw-router-conduit-masked.mp4': 'portrait phone clip with a mask box over the router label',
  'raw-ip-camera-mount-masked.mp4': 'portrait phone clip; was one of four small cards',
  'a3-ring-buffer-timeline.mp4': 'repeats what the pipeline diagram already shows',
  'a3-toy-gecko-raw.mp4': 'same scene as the tracking replay, without the boxes',
  'ev-handtest-1.mp4': '5 Nov phone filming a screen: blurry, Chinese early build',
  'ev-handtest-2.mp4': '5 Nov phone filming a screen: blurry, Chinese early build',
  'ev-toygecko-onsite.mp4': '5 Nov phone filming a screen: blurry, Chinese early build',
  'ev-hand-onsite.mp4': '5 Nov phone filming a screen: blurry, a face had to be covered',
  'ev-filtering-20261204.mp4': '4 Dec phone filming a screen: Chinese early build',
  'gecko-real/gecko-20261112-hand-supported.mp4': '12 Nov desk test, replaced by the 12 Dec enclosure material',
  'gecko-real/gecko-20261112-edge-entry.mp4': '12 Nov desk test, replaced by the 12 Dec enclosure material',
  'gecko-real/gecko-20261112-table-crawl.mp4': '12 Nov desk test, replaced by the 12 Dec enclosure material',
  'images/photo-router-disk-apart.jpg': 'an earlier bench setup, not part of the Wi-Fi test',
  'images/photo-rack-router-masked.jpg': 'mask box over the router label',
  'images/photo-console-20261204.png': 'the old Chinese console',
} as const;

let files: Set<string> | undefined;
export const hasMedia = (src: string) => {
  files ??= new Set(getStaticFiles().map((f) => f.name));
  return files.has(src);
};
