import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Compare, Metric, Tag} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Footage} from '../components/Footage';
import {Pipeline} from '../components/Pipeline';
import {Placeholder} from '../components/Placeholder';
import {card, cards} from '../copy';
import {FACTS} from '../facts';
import {FLICKER} from '../labels';
import {IMAGES, SHOTS, hasMedia} from '../media';
import {C, M, enter, mono, type} from '../theme';

/** Toy gecko tracking replay beside the five detection steps. */
const ToyGecko: React.FC = () => {
  const frame = useCurrentFrame();
  const label = cards('camera', 'label')[1];
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', left: M, top: 150, width: 1104, height: 621, borderRadius: 24, overflow: 'hidden', border: `1px solid ${C.hairline}`}}>
        {/* The replay's own status strip is cut off at the foot of the proxy; this crops just above it. */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: '114%'}}>
          <Footage shot={SHOTS.toyGecko} push={0.03} compact />
        </div>
      </div>
      <Tag label={label.label} at={6} />
      <div style={{position: 'absolute', left: 1256, top: 150, width: 568}}>
        {cards('camera', 'step').map((step, i) => {
          const on = frame >= 12 + i * 50;
          return (
            <div key={step.label} style={{display: 'flex', gap: 24, height: 124, opacity: on ? 1 : 0.35, borderTop: i ? `1px solid ${C.hairline}` : undefined, paddingTop: 18, boxSizing: 'border-box'}}>
              <div style={{...type.mono, fontSize: 24, color: on ? C.cyan : C.dim, width: 40, paddingTop: 6}}>{step.number}</div>
              <div>
                <div style={{...type.body, fontWeight: 700, fontSize: 30}}>{step.label}</div>
                <div style={{...type.body, fontSize: 24, color: C.dim, marginTop: 6}}>{step.note}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** The night clip with a time ruler: the clip already holds the seconds before the motion. */
const NightClip: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const label = cards('camera', 'label')[0];
  const [x0, perSecond, seconds] = [176, 196, 8];
  const at = (s: number) => x0 + s * perSecond;
  const now = SHOTS.nightHandRuler.from + frame / fps;
  return (
    <AbsoluteFill>
      <Footage shot={SHOTS.nightHandRuler} push={0.03} />
      <Tag label={label.note ?? ''} at={6} style={{top: 120}} />
      <svg width="100%" height="100%" style={{position: 'absolute', ...enter(frame, 10)}}>
        <rect x={M} y={700} width={1728} height={140} rx={16} fill="rgba(8,13,16,0.8)" stroke={C.hairline} />
        <rect x={at(0)} y={768} width={FACTS.eventPreRoll * perSecond} height={16} rx={4} fill={C.cyan} opacity={0.35} />
        <line x1={at(0)} x2={at(seconds)} y1={776} y2={776} stroke={C.dim} strokeWidth={2} />
        {Array.from({length: seconds + 1}, (_, s) => (
          <g key={s}>
            <line x1={at(s)} x2={at(s)} y1={766} y2={786} stroke={C.dim} strokeWidth={2} />
            <text x={at(s)} y={822} textAnchor="middle" fontFamily={mono} fontSize={24} fill={C.dim}>
              {s} s
            </text>
          </g>
        ))}
        <line x1={at(FACTS.eventPreRoll)} x2={at(FACTS.eventPreRoll)} y1={722} y2={790} stroke={C.cyan} strokeWidth={3} />
        <text x={at(FACTS.eventPreRoll) + 16} y={746} fontFamily={mono} fontWeight={500} fontSize={24} fill={C.text}>
          {label.label}
        </text>
        <line x1={at(now)} x2={at(now)} y1={756} y2={796} stroke={C.text} strokeWidth={3} />
      </svg>
    </AbsoluteFill>
  );
};

const Numbers: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg, flexDirection: 'row', gap: 48, padding: `248px ${M}px 0`}}>
    {[3, 4, 1].map((n, i) => (
      <Metric key={n} card={card('camera', 'metric', n)} at={6 + i * 8} size={62} style={{flex: 1, height: 330}} />
    ))}
  </AbsoluteFill>
);

/** The diagram's own captions are too small at this size, so it is cropped above them and labelled again. */
const Flicker: React.FC = () => {
  const frame = useCurrentFrame();
  const scale = 0.6;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', left: M, top: 168, width: 1920 * scale, height: 840 * scale, borderRadius: 24, overflow: 'hidden', border: `1px solid ${C.hairline}`, ...enter(frame, 4)}}>
        {hasMedia(IMAGES.flicker) ? (
          <Img src={staticFile(IMAGES.flicker)} style={{position: 'absolute', width: 1920 * scale, top: -40 * scale}} />
        ) : (
          <Placeholder compact what={`Missing file: public/${IMAGES.flicker}`} />
        )}
      </div>
      {FLICKER.map((label, i) => (
        <div key={label} style={{...type.body, fontWeight: 600, fontSize: 28, position: 'absolute', top: 700, left: M + [468, 1452][i] * scale - 200, width: 400, textAlign: 'center', ...enter(frame, 14)}}>
          {label}
        </div>
      ))}
      <div style={{position: 'absolute', left: 1296, top: 168, width: 528, display: 'flex', flexDirection: 'column', gap: 32}}>
        <Metric card={card('camera', 'metric', 6)} at={20} />
        <Compare card={card('camera', 'compare')} at={32} />
      </div>
    </AbsoluteFill>
  );
};

export const Camera: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="camera"
      parts={{
        intro: <ChapterIntro module="camera" />,
        pipeline: <Pipeline />,
        toy: <ToyGecko />,
        night: <NightClip />,
        metrics: <Numbers />,
        flicker: <Flicker />,
        recap: <Pipeline settled />,
      }}
    />
    <Captions scene="camera" />
  </AbsoluteFill>
);
