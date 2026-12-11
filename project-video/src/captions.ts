import {copy} from './copy';
import {captionWindows, type SceneId} from './timing';

export const captionsFor = (id: SceneId) =>
  captionWindows(id).map(({index, from, to}) => {
    const caption = copy(id).captions[index];
    if (!caption) throw new Error(`copy.json: scene "${id}" has no caption #${index}`);
    return {...caption, from, to};
  });
