import React from 'react';
import {AbsoluteFill, Sequence, Series} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Compare, Metric, Tag} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Crop} from '../components/Crop';
import {Spot} from '../components/Spot';
import {Photo, Terminal, Test} from '../components/Test';
import {captionAt} from '../captions';
import {card} from '../copy';
import {BACKUP_TIMER, EVIDENCE} from '../labels';
import {CONSOLE_CPU_TEMP, IMAGES, NODE_RED_TABS, PAGE, SHOTS} from '../media';
import {C, M} from '../theme';
import {BEATS} from '../timing';

// The two count lines in the mongosh take, in recording pixels. The second cut is framed so the new number
// lands exactly where the old one was.
const COUNT_BEFORE = [12, 427, 100, 34] as const;
const COUNT_AFTER = [12, 479, 100, 34] as const;
const ZOOM = 1.35;
const beforeFrames = 156;

const Mongo: React.FC = () => (
  <AbsoluteFill>
    <Series>
      <Series.Sequence durationInFrames={beforeFrames}>
        <Spot
          shot={SHOTS.mongoBefore}
          page={PAGE.terminal}
          views={[{at: 0, x: 0, y: 0, z: 1}, {at: 84, x: 0, y: COUNT_BEFORE[1] - 310, z: ZOOM}]}
          rings={[{from: 98, rect: COUNT_BEFORE}]}
        />
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.server.liveWrites - beforeFrames}>
        <Spot shot={SHOTS.mongoAfter} page={PAGE.terminal} views={[{at: 0, x: 0, y: COUNT_AFTER[1] - 310, z: ZOOM}]} rings={[{from: -30, rect: COUNT_AFTER}]} />
      </Series.Sequence>
    </Series>
    <Compare card={card('server', 'live-writes-compare')} at={108} size={38} style={{position: 'absolute', left: 968, top: 420, width: 808}} />
  </AbsoluteFill>
);

/** One Node-RED for every team: the start of its tab bar, and the count. */
const NodeRed: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Crop shot={SHOTS.nodeRedTabs} rect={NODE_RED_TABS} width={1728} fallback={card('server', 'services-flows').label} style={{position: 'absolute', left: M, top: 150}} />
    <Metric card={card('server', 'services-flows')} at={14} size={56} style={{position: 'absolute', left: 1272, top: 560, width: 504}} />
  </AbsoluteFill>
);

/** What was done about the overheating: the heatsink and fan on the board, and the temperature the console now shows. */
const Cooling: React.FC = () => (
  <div style={{display: 'flex', flexDirection: 'column', gap: 20, height: '100%'}}>
    <div style={{position: 'relative', flex: 1, minHeight: 0}}>
      <Photo fill src={IMAGES.rockCooling} />
      <Tag label={EVIDENCE.cooling} at={4} style={{left: 20, top: 20}} />
    </div>
    <div style={{position: 'relative'}}>
      <Crop shot={SHOTS.consoleBoard} rect={CONSOLE_CPU_TEMP} width={1056} fallback={EVIDENCE.strip} />
      <Tag label={EVIDENCE.strip} at={8} style={{left: 'auto', right: 20, top: 20}} />
    </div>
  </div>
);

/** The 8 Dec results as numbers only; then the 12 Dec timer output, so the picture and the caption name the same day. */
const Backup: React.FC = () => {
  const daily = captionAt('server', 'backup-restore-3', 'backup');
  const half = (1920 - 2 * M - 48) / 2;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Sequence durationInFrames={daily}>
        <Metric card={card('server', 'backup-restore-backup')} at={6} size={96} style={{position: 'absolute', left: M, top: 150, width: half}} />
        <Metric card={card('server', 'backup-restore-restore')} at={20} size={96} color={C.green} style={{position: 'absolute', left: M + half + 48, top: 150, width: half}} />
      </Sequence>
      <Sequence from={daily}>
        <div style={{position: 'absolute', left: M, top: 150, width: 1920 - 2 * M, height: 400}}>
          <Terminal lines={BACKUP_TIMER} />
          <Tag label={EVIDENCE.backupDaily} at={4} style={{left: 20, top: 20}} />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

export const Server: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="server"
      parts={{
        intro: <ChapterIntro module="server" />,
        agenda: <Agenda scene="server" />,
        services: <NodeRed />,
        liveWrites: <Mongo />,
        backup: <Backup />,
        heat: (
          <Test
            scene="server"
            part="overheating"
            evidence={<Cooling />}
            conditions={[]}
            results={['overheating-peak', 'overheating-cooling']}
            resultAt={20}
            alert="overheating-peak"
          />
        ),
      }}
    />
    <Captions scene="server" />
  </AbsoluteFill>
);
