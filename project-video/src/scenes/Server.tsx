import React from 'react';
import {AbsoluteFill, Series, useCurrentFrame} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Compare, Metric, Panel} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Footage} from '../components/Footage';
import {Spot} from '../components/Spot';
import {card, cards} from '../copy';
import {PAGE, SHOTS} from '../media';
import {C, M, enter, type} from '../theme';
import {BEATS} from '../timing';

// The two count lines in the mongosh take, in recording pixels. The second cut is framed so the new number
// lands exactly where the old one was.
const COUNT_BEFORE = [12, 427, 100, 34] as const;
const COUNT_AFTER = [12, 479, 100, 34] as const;
const ZOOM = 1.35;
const beforeFrames = 222;

const Mongo: React.FC = () => (
  <AbsoluteFill>
    <Series>
      <Series.Sequence durationInFrames={beforeFrames}>
        <Spot
          shot={SHOTS.mongoBefore}
          page={PAGE.terminal}
          views={[{at: 0, x: 0, y: 0, z: 1}, {at: 128, x: 0, y: COUNT_BEFORE[1] - 310, z: ZOOM}]}
          rings={[{from: 142, rect: COUNT_BEFORE}]}
        />
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.server.mongo - beforeFrames}>
        <Spot shot={SHOTS.mongoAfter} page={PAGE.terminal} views={[{at: 0, x: 0, y: COUNT_AFTER[1] - 310, z: ZOOM}]} rings={[{from: -30, rect: COUNT_AFTER}]} />
      </Series.Sequence>
    </Series>
    <Compare card={card('server', 'compare')} at={152} size={38} style={{position: 'absolute', left: 968, top: 420, width: 808}} />
  </AbsoluteFill>
);

/** All teams' tabs on one Node-RED, then our own camera flow. Framed so only the tab bar and the canvas show. */
const NodeRed: React.FC = () => (
  <AbsoluteFill>
    <Series>
      <Series.Sequence durationInFrames={66}>
        <Spot shot={SHOTS.nodeRedTabs} page={PAGE.nodeRed} views={[{at: 0, x: 219, y: 0, z: ZOOM}]} rings={[{from: 8, rect: [224, 3, 1414, 36]}]} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.server.nodered - 66}>
        <Spot shot={SHOTS.nodeRedFlow} page={PAGE.nodeRed} views={[{at: 0, x: 219, y: 44, z: ZOOM}]} />
      </Series.Sequence>
    </Series>
    <Metric card={card('server', 'metric', 0)} at={14} size={56} style={{position: 'absolute', left: 1272, top: 560, width: 504}} />
  </AbsoluteFill>
);

const Cards: React.FC<{children: [React.ReactNode, React.ReactNode]}> = ({children}) => (
  <AbsoluteFill style={{flexDirection: 'row', gap: 48, padding: `232px ${M}px 0`}}>{children}</AbsoluteFill>
);

const Cooling: React.FC = () => {
  const frame = useCurrentFrame();
  const upgrade = cards('server', 'label')[0];
  return (
    <AbsoluteFill>
      <Footage shot={SHOTS.rockCooling} push={0.05} />
      <AbsoluteFill style={{backgroundColor: 'rgba(8,13,16,0.74)'}} />
      <Cards>
        <Metric card={card('server', 'metric', 3)} at={8} size={128} color={C.orange} style={{flex: 1, height: 380}} />
        <Panel style={{flex: 1, height: 380, display: 'flex', flexDirection: 'column', gap: 16, ...enter(frame, 168)}}>
          <div style={type.eyebrow}>{upgrade.label}</div>
          <div style={{...type.title, fontSize: 60, lineHeight: 1.15, marginTop: 8}}>{upgrade.note}</div>
        </Panel>
      </Cards>
    </AbsoluteFill>
  );
};

export const Server: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="server"
      parts={{
        intro: <ChapterIntro module="server" />,
        mongo: <Mongo />,
        nodered: <NodeRed />,
        hiding: (
          <Spot
            shot={SHOTS.hidingHistory}
            page={PAGE.hiding}
            views={[{at: 0, x: 0, y: 0, z: 1}, {at: 10, x: 0, y: 240, z: 1}]}
            rings={[{from: 22, rect: [40, 660, 1840, 420]}]}
          />
        ),
        backup: (
          <AbsoluteFill style={{backgroundColor: C.bg}}>
            <Cards>
              <Metric card={card('server', 'metric', 1)} at={8} size={128} style={{flex: 1, height: 380}} />
              <Metric card={card('server', 'metric', 2)} at={138} size={128} color={C.green} style={{flex: 1, height: 380}} />
            </Cards>
          </AbsoluteFill>
        ),
        heat: <Cooling />,
      }}
    />
    <Captions scene="server" />
  </AbsoluteFill>
);
