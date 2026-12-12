import React from 'react';
import {Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import {MUSIC, SFX, TARGET_LUFS, dbToGain, musicPasses, passGain} from '../audio';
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

/** The music bed at TARGET_LUFS for the whole film: fades, cuts and loops as audio.ts lays them out. */
export const Music: React.FC<{trackSeconds: number}> = ({trackSeconds}) => {
  const {durationInFrames, fps} = useVideoConfig();
  if (!hasMedia(MUSIC.file) || trackSeconds <= 0) return null;
  const film = durationInFrames / fps;
  const passes = musicPasses(trackSeconds, film);
  const bed = dbToGain(TARGET_LUFS - MUSIC.lufs);
  return (
    <>
      {passes.map((pass, i) => {
        const start = Math.round(pass.at * fps);
        return (
          <Sequence key={i} from={start} durationInFrames={Math.round(pass.length * fps)} layout="none">
            <Audio src={staticFile(MUSIC.file)} startFrom={Math.round(pass.from * fps)} volume={(f) => bed * passGain(passes, i, (start + f) / fps, film)} />
          </Sequence>
        );
      })}
    </>
  );
};
