import raw from '../copy/copy.json';
import type {SceneId} from './timing';

// All on-screen wording comes from copy/copy.json. Components pick texts by position, so wording can change freely;
// adding or removing an entry means updating the scene that uses it (and CAPTIONS in timing.ts for captions).

export type Card = {
  kind: 'metric' | 'step' | 'label' | 'compare' | 'match' | 'credit';
  label: string;
  number?: string;
  value?: string;
  note?: string;
  before?: string;
  after?: string;
  left?: string;
  right?: string;
  status?: string;
};

type Scene = {
  id: string;
  chapter: null | {number: string; title: string; owner: string};
  captions: {text: string; minSeconds: number}[];
  cards: Card[];
  placeholders: {text: string}[];
};

const scenes = raw.scenes as Scene[];

export const copy = (id: SceneId): Scene => {
  const scene = scenes.find((s) => s.id === id);
  if (!scene) throw new Error(`copy.json has no scene "${id}"`);
  return scene;
};

/** The nth card of one kind in a scene. */
export const card = (id: SceneId, kind: Card['kind'], n = 0): Card => {
  const found = copy(id).cards.filter((c) => c.kind === kind)[n];
  if (!found) throw new Error(`copy.json: scene "${id}" has no ${kind} card #${n}`);
  return found;
};

export const cards = (id: SceneId, kind: Card['kind']): Card[] => copy(id).cards.filter((c) => c.kind === kind);

export const chapter = (id: SceneId) => {
  const found = copy(id).chapter;
  if (!found) throw new Error(`copy.json: scene "${id}" is not a chapter`);
  return found;
};

/** "SHOT NEEDED · <what>, landscape, 8 s" split into its parts. */
export const placeholder = (id: SceneId, n = 0) => {
  const found = copy(id).placeholders[n];
  if (!found) throw new Error(`copy.json: scene "${id}" has no placeholder #${n}`);
  const text = found.text.replace(/^SHOT NEEDED\s*·\s*/, '');
  const spec = text.match(/^(.*),\s*((?:\d+\s*×\s*)?(?:landscape|portrait)),\s*(\d+\s*s(?:\s+each)?)$/);
  return spec ? {what: spec[1], spec: `${spec[2]} · ${spec[3]}`} : {what: text, spec: ''};
};

/** The four module chapters, in film order. */
export const MODULES = ['hardware', 'camera', 'thermal', 'server'] as const;
export type ModuleId = (typeof MODULES)[number];
