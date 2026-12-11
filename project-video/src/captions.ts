import {copy} from './copy';
import {beatStart, captionWindows, type SceneId} from './timing';

export const captionsFor = (id: SceneId) => {
  const captions = copy(id).captions;
  return captionWindows(id, captions).map((window) => ({...window, text: captions.find((c) => c.id === window.id)!.text}));
};

/** The frame, counted from the start of `beat`, at which a caption comes on: for visuals that arrive with their caption. */
export const captionAt = (id: SceneId, captionId: string, beat: string) => {
  const window = captionsFor(id).find((c) => c.id === captionId);
  if (!window) throw new Error(`copy.json: scene "${id}" shows no caption "${captionId}"`);
  return window.from - beatStart(id, beat);
};
