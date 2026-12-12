import React from 'react';
import {Composition, staticFile} from 'remotion';
import {MUSIC} from './audio';
import {GeckoDemo, type GeckoDemoProps} from './GeckoDemo';
import {hasMedia} from './media';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './timing';

/** The music's length decides whether it has to loop, so it is read from the file itself. */
const musicSeconds = () =>
  new Promise<number>((resolve, reject) => {
    if (!hasMedia(MUSIC.file)) return resolve(0);
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => resolve(audio.duration);
    audio.onerror = () => reject(new Error(`Cannot read public/${MUSIC.file}`));
    audio.src = staticFile(MUSIC.file);
  });

export const Root: React.FC = () => (
  <Composition
    id="GeckoDemo"
    component={GeckoDemo}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={TOTAL_FRAMES}
    defaultProps={{musicSeconds: 0} satisfies GeckoDemoProps}
    calculateMetadata={async ({props}) => ({props: {...props, musicSeconds: await musicSeconds()}})}
  />
);
