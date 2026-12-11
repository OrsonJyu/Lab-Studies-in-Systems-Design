import raw from '../copy/copy.json';
import type {SceneId} from './timing';

// All on-screen wording comes from copy/copy.json. Scenes pick texts by id, so wording can change freely;
// adding or removing an entry means updating the scene that uses it. Which beat shows which part is in timing.ts.

export type Card = {
  id: string;
  part: string | null;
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

/** One entry of a chapter's agenda: something the chapter explains (function) or shows working (test). */
export type Part = {id: string; label: string; kind: 'function' | 'test' | 'section'};

type Scene = {
  id: string;
  chapter: null | {number: string; title: string; owner: string};
  /** Which label of the progress bar this scene lights, if any. */
  progressIndex: number | null;
  agenda: Part[];
  captions: {id: string; part: string | null; text: string; minSeconds: number}[];
  cards: Card[];
  placeholders: {id: string; part: string | null; text: string}[];
};

const scenes = raw.scenes as Scene[];

/** The labels of the progress bar, in film order. */
export const PROGRESS = raw.progress as string[];

export const copy = (id: SceneId): Scene => {
  const scene = scenes.find((s) => s.id === id);
  if (!scene) throw new Error(`copy.json has no scene "${id}"`);
  return scene;
};

export const card = (id: SceneId, cardId: string): Card => {
  const found = copy(id).cards.find((c) => c.id === cardId);
  if (!found) throw new Error(`copy.json: scene "${id}" has no card "${cardId}"`);
  return found;
};

/** A scene's cards of one kind, in copy order; with `part`, only that part's. */
export const cards = (id: SceneId, kind: Card['kind'], part?: string): Card[] =>
  copy(id).cards.filter((c) => c.kind === kind && (part === undefined || c.part === part));

export const chapter = (id: SceneId) => {
  const found = copy(id).chapter;
  if (!found) throw new Error(`copy.json: scene "${id}" is not a chapter`);
  return found;
};

export const part = (id: SceneId, partId: string): Part => {
  const found = copy(id).agenda.find((p) => p.id === partId);
  if (!found) throw new Error(`copy.json: scene "${id}" has no agenda entry "${partId}"`);
  return found;
};

/** What the progress bar says under itself while a part is on: "Test 3 / 6 · LED flicker", or just the label. */
export const subLabel = (id: SceneId, partId: string): string => {
  const found = part(id, partId);
  if (found.kind !== 'test') return found.label;
  const tests = copy(id).agenda.filter((p) => p.kind === 'test');
  return `Test ${tests.indexOf(found) + 1} / ${tests.length} · ${found.label}`;
};

/** "SHOT NEEDED · <what>, landscape, 8 s" split into its parts; undefined if the copy has no such placeholder. */
export const placeholder = (id: SceneId, placeholderId: string) => {
  const found = copy(id).placeholders.find((p) => p.id === placeholderId);
  if (!found) return undefined;
  const text = found.text.replace(/^SHOT NEEDED\s*·\s*/, '');
  const spec = text.match(/^(.*),\s*((?:\d+\s*×\s*)?(?:landscape|portrait)),\s*(\d+\s*s(?:\s+each)?)$/);
  return spec ? {what: spec[1], spec: `${spec[2]} · ${spec[3]}`} : {what: text, spec: ''};
};

/** The chapters, in film order: the four modules, then the end-to-end trace. */
export const CHAPTERS = ['hardware', 'camera', 'thermal', 'server', 'end-to-end'] as const;
export type ChapterId = (typeof CHAPTERS)[number];
