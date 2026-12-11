import React from 'react';
import {Audio, Sequence, interpolate, staticFile, useVideoConfig} from 'remotion';
import {MUSIC, SFX, TARGET_LUFS, dbToGain, musicPasses} from '../audio';
import {hasMedia} from '../media';

/** One sound effect starting at frame `at` of the enclosing sequence. Silent if the file is not there. */
export const Sfx: React.FC<{name: keyof typeof SFX; at: number}> = ({name, at}) => {
  const {file, filePeak, peak} = SFX[name];
  if (!hasMedia(file)) return null;
  return (
    <Sequence from={at} layout="none">
      <Audio src={staticFile(file)} volume={dbToGain(peak - filePeak)} />
    </Sequence>
  );
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** Equal-power fade: 0 → 1 as t goes 0 → 1. */
const fade = (t: number) => Math.sin((Math.min(1, Math.max(0, t)) * Math.PI) / 2);

/** The music bed at TARGET_LUFS for the whole film: fade in, fade out, and bar-line loops if the track is short. */
export const Music: React.FC<{trackSeconds: number}> = ({trackSeconds}) => {
  const {durationInFrames, fps} = useVideoConfig();
  if (!hasMedia(MUSIC.file) || trackSeconds <= 0) return null;
  const passes = musicPasses(trackSeconds, durationInFrames / fps);
  const bed = dbToGain(TARGET_LUFS - MUSIC.lufs);
  const cross = MUSIC.loopCrossfade * fps;
  return (
    <>
      {passes.map((pass, i) => {
        const start = Math.round(pass.at * fps);
        const length = Math.round(pass.length * fps);
        return (
          <Sequence key={i} from={start} durationInFrames={length} layout="none">
            <Audio
              src={staticFile(MUSIC.file)}
              startFrom={Math.round(pass.from * fps)}
              volume={(f) =>
                bed *
                (i > 0 ? fade(f / cross) : 1) *
                (i < passes.length - 1 ? fade((length - f) / cross) : 1) *
                interpolate(start + f, [0, MUSIC.fadeIn * fps, durationInFrames - MUSIC.fadeOut * fps, durationInFrames], [0, 1, 1, 0], clamp)
              }
            />
          </Sequence>
        );
      })}
    </>
  );
};
