import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Compare, Metric, Tag} from '../components/Cards';
import {Crop} from '../components/Crop';
import {Spot, type View} from '../components/Spot';
import {Photo, Terminal} from '../components/Test';
import {captionAt} from '../captions';
import {card} from '../copy';
import {BACKUP_TIMER, EVIDENCE} from '../labels';
import {IMAGES, NODE_RED_TABS, PAGE, SHOTS} from '../media';
import {C, M, enter} from '../theme';

// The two count lines in the mongosh take, in recording pixels. When the take skips ahead, the view moves with it so
// the new number lands exactly where the old one was.
const COUNT_BEFORE = [12, 427, 100, 34] as const;
const COUNT_AFTER = [12, 479, 100, 34] as const;
const onCount = (rect: readonly number[]): View => ({x: 0, y: rect[1] - 310, z: 1.35});
/** Frame at which the take skips from the first count to the later output. */
const LATER = 150;

/** One shot of the shell: a slow push onto the count as it is typed, then the same line a moment later. */
const LiveWrites: React.FC = () => (
  <AbsoluteFill>
    <Spot
      src={SHOTS.mongo.src}
      page={PAGE.terminal}
      takes={[
        {from: 46.8, to: 54.4, frames: LATER},
        {from: 57.8, to: 61.2, frames: 102},
      ]}
      views={[
        {at: 0, x: 0, y: 0, z: 1},
        {at: 24, ...onCount(COUNT_BEFORE), glide: 80},
        {at: LATER, ...onCount(COUNT_AFTER), glide: 0},
      ]}
      marks={[
        // The count is typed at 51.5 s, but the output under it keeps scrolling the line up until 52.7 s.
        {at: 120, rect: COUNT_BEFORE},
        {at: LATER, rect: COUNT_AFTER, glide: 0},
      ]}
    />
    <Compare card={s('live-writes-compare')} at={LATER + 12} size={38} style={{position: 'absolute', left: 968, top: 420, width: 808}} />
  </AbsoluteFill>
);

/** The alarm on its own; then, with the second caption, what was done about it and the temperatures before and after. */
const Heat: React.FC = () => {
  const frame = useCurrentFrame();
  const fix = captionAt('server', 'overheating-2', 'heat');
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Metric card={s('overheating-peak')} at={6} size={120} color={C.orange} style={{position: 'absolute', left: M, top: 150, width: 800}} />
      <Compare card={s('overheating-cooling')} at={fix + 12} size={38} style={{position: 'absolute', left: M, top: 510, width: 800}} />
      <div style={{position: 'absolute', left: M + 848, top: 150, width: 1920 - 2 * M - 848, height: 594, ...enter(frame, fix)}}>
        <Photo fill src={IMAGES.rockCooling} />
        <Tag label={EVIDENCE.cooling} at={fix + 4} style={{left: 20, top: 20}} />
      </div>
    </AbsoluteFill>
  );
};

const s = (id: string) => card('server', id);

/** One Node-RED for every team: the start of its tab bar, and the count. */
const NodeRed: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Crop shot={SHOTS.nodeRedTabs} rect={NODE_RED_TABS} width={1728} fallback={s('services-flows').label} style={{position: 'absolute', left: M, top: 150}} />
    <Metric card={s('services-flows')} at={14} size={56} style={{position: 'absolute', left: 1272, top: 560, width: 504}} />
  </AbsoluteFill>
);

export const Server: React.FC = () => {
  const half = (1920 - 2 * M - 48) / 2;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Beats
        scene="server"
        parts={{
          intro: <Agenda scene="server" />,
          services: <NodeRed />,
          liveWrites: <LiveWrites />,
          // The 8 Dec results as numbers only; then the 12 Dec timer output. Each shot's picture and caption name the same day.
          backupResult: (
            <AbsoluteFill style={{backgroundColor: C.bg}}>
              <Metric card={s('backup-restore-backup')} at={6} size={96} style={{position: 'absolute', left: M, top: 150, width: half}} />
              <Metric card={s('backup-restore-restore')} at={20} size={96} color={C.green} style={{position: 'absolute', left: M + half + 48, top: 150, width: half}} />
            </AbsoluteFill>
          ),
          backupTimer: (
            <AbsoluteFill style={{backgroundColor: C.bg}}>
              <div style={{position: 'absolute', left: M, top: 150, width: 1920 - 2 * M, height: 400}}>
                <Terminal lines={BACKUP_TIMER} />
                <Tag label={EVIDENCE.backupDaily} at={4} style={{left: 20, top: 20}} />
              </div>
            </AbsoluteFill>
          ),
          heat: <Heat />,
        }}
      />
      <Captions scene="server" />
    </AbsoluteFill>
  );
};
