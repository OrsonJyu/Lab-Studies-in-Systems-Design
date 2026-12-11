import React from 'react';
import {Composition} from 'remotion';
import {GeckoDemo} from './GeckoDemo';
import {FPS, HEIGHT, TOTAL_FRAMES, WIDTH} from './timing';

export const Root: React.FC = () => (
  <Composition id="GeckoDemo" component={GeckoDemo} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={TOTAL_FRAMES} />
);
