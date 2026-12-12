import React from 'react';
import {AbsoluteFill, Series, useCurrentFrame, useVideoConfig} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Crop} from '../components/Crop';
import {Footage, playRate} from '../components/Footage';
import {Pipeline} from '../components/Pipeline';
import {Clip, Photo, Screen, Test} from '../components/Test';
import {captionAt} from '../captions';
import {card, cards} from '../copy';
import {FACTS} from '../facts';
import {EVIDENCE} from '../labels';
import {IMAGES, SHOTS, UNIT_TESTS_TEXT, type Shot} from '../media';
import {C, M, enter, mono, type} from '../theme';
import {BEATS} from '../timing';

/** A small tag inside the evidence slot, top left. */
const SlotTag: React.FC<{label: string}> = ({label}) => <Tag label={label} at={4} style={{left: 20, top: 20}} />;

/** The toy gecko, first as the camera saw it, then with the tracker's boxes, beside the five detection steps. */
const Detects: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const [raw, early] = [60, 84];
  const steps = cards('camera', 'step', 'detects');
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', left: M, top: 150, width: 1104, height: 621, borderRadius: 24, overflow: 'hidden', border: `1px solid ${C.hairline}`}}>
        <Series>
          <Series.Sequence durationInFrames={raw}>
            <Footage shot={SHOTS.toyGeckoRaw} push={0.03} compact />
            <SlotTag label={EVIDENCE.raw} />
          </Series.Sequence>
          <Series.Sequence durationInFrames={durationInFrames - raw - early}>
            {/* The replay's own status strip is cut off at the foot of the proxy; this crops just above it. */}
            <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: '114%'}}>
              <Footage shot={SHOTS.toyGecko} push={0.03} compact />
            </div>
            <SlotTag label={EVIDENCE.tracked} />
          </Series.Sequence>
          {/* The same boxes and track on the real enclosure, in the early console. */}
          <Series.Sequence durationInFrames={early}>
            <Screen shot={SHOTS.evFiltering} date={EVIDENCE.early4Dec} />
          </Series.Sequence>
        </Series>
      </div>
      <Tag label={card('camera', 'detects-toy-label').label} at={6} />
      <div style={{position: 'absolute', left: 1256, top: 150, width: 568}}>
        {steps.map((step, i) => {
          const on = frame >= 12 + i * 42;
          return (
            <div key={step.id} style={{display: 'flex', gap: 24, height: 124, opacity: on ? 1 : 0.35, borderTop: i ? `1px solid ${C.hairline}` : undefined, paddingTop: 18, boxSizing: 'border-box'}}>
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

/**
 * A recorder clip with a ruler of its own seconds: the clip already holds the time before the motion.
 * `motion` marks where the motion was detected, and is left out where FACTS.md has no figure for it.
 * `lift` raises the picture, for a clip whose action is at the foot of the frame, under the ruler and the caption.
 */
const RulerClip: React.FC<{shot: Shot; tag: string; motion?: {at: number; label: string}; lift?: number; seconds?: number}> = ({shot, tag, motion, lift = 0, seconds = 8}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  const [x0, perSecond] = [176, 1568 / seconds];
  const at = (s: number) => x0 + s * perSecond;
  const now = shot.from + (frame / fps) * playRate(shot, durationInFrames, fps);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{top: -lift}}>
        <Footage shot={shot} push={lift ? 0 : 0.03} />
      </AbsoluteFill>
      <Tag label={tag} at={6} style={{top: 136}} />
      <svg width="100%" height="100%" style={{position: 'absolute', ...enter(frame, 10)}}>
        <rect x={M} y={700} width={1728} height={140} rx={16} fill="rgba(8,13,16,0.8)" stroke={C.hairline} />
        {motion ? <rect x={at(0)} y={768} width={motion.at * perSecond} height={16} rx={4} fill={C.cyan} opacity={0.35} /> : null}
        <line x1={at(0)} x2={at(seconds)} y1={776} y2={776} stroke={C.dim} strokeWidth={2} />
        {Array.from({length: seconds + 1}, (_, s) => (
          <g key={s}>
            <line x1={at(s)} x2={at(s)} y1={766} y2={786} stroke={C.dim} strokeWidth={2} />
            <text x={at(s)} y={822} textAnchor="middle" fontFamily={mono} fontSize={24} fill={C.dim}>
              {s} s
            </text>
          </g>
        ))}
        {motion ? (
          <>
            <line x1={at(motion.at)} x2={at(motion.at)} y1={722} y2={790} stroke={C.cyan} strokeWidth={3} />
            <text x={at(motion.at) + 16} y={746} fontFamily={mono} fontWeight={500} fontSize={24} fill={C.text}>
              {motion.label}
            </text>
          </>
        ) : null}
        <line x1={at(now)} x2={at(now)} y1={756} y2={796} stroke={C.text} strokeWidth={3} />
      </svg>
    </AbsoluteFill>
  );
};

/** Several takes in one evidence slot, one after the other, each for an equal share of the beat. */
const Takes: React.FC<{children: React.ReactNode[]}> = ({children}) => {
  const {durationInFrames} = useVideoConfig();
  const each = Math.ceil(durationInFrames / children.length);
  return (
    <Series>
      {children.map((take, i) => (
        <Series.Sequence key={i} durationInFrames={each}>
          {take}
        </Series.Sequence>
      ))}
    </Series>
  );
};

export const Camera: React.FC = () => {
  const early = (id: string) => card('camera', id).label;
  const night = card('camera', 'pre-roll-night-label');
  const earlyTake = 72;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Beats
        scene="camera"
        parts={{
          intro: <ChapterIntro module="camera" />,
          agenda: <Agenda scene="camera" />,
          pipeline: <Pipeline />,
          // The desk replay names each phase in its own status strip: pre-roll already in RAM, motion, stillness.
          buffer: (
            <Test
              scene="camera"
              part="records"
              evidence={<Clip shot={SHOTS.ringBuffer} />}
              conditions={['records-systemd']}
              results={['records-main-stream', 'records-preroll-target']}
              resultAt={20}
            />
          ),
          detects: <Detects />,
          latency: (
            <Test
              scene="camera"
              part="latency"
              evidence={<Screen portrait shot={SHOTS.evLatency} date={early('latency-early-label')} />}
              results={['latency-result']}
              resultAt={captionAt('camera', 'latency-2', 'latency')}
            />
          ),
          // The caption names both hand tests, so both are shown under it: 5 Nov first, then the night clip.
          preRoll: (
            <Series>
              <Series.Sequence durationInFrames={earlyTake}>
                <Test
                  scene="camera"
                  part="pre-roll"
                  evidence={<Screen shot={SHOTS.evHandTest1} date={early('pre-roll-early-label')} />}
                  conditions={['pre-roll-early-label']}
                  results={['pre-roll-nov5']}
                  resultAt={8}
                />
              </Series.Sequence>
              <Series.Sequence durationInFrames={BEATS.camera.preRoll - earlyTake}>
                <RulerClip shot={SHOTS.nightHandRuler} tag={night.note ?? ''} motion={{at: FACTS.eventPreRoll, label: night.label}} />
              </Series.Sequence>
            </Series>
          ),
          // A real trigger: the desk is empty when the clip starts.
          preRollReal: <RulerClip shot={SHOTS.geckoPreRoll} tag={EVIDENCE.realGecko} lift={380} seconds={10} />,
          firstRun: (
            <Test
              scene="camera"
              part="false-triggers"
              evidence={<Clip shot={SHOTS.evFirstRun} push={0} />}
              conditions={[]}
              results={['false-triggers-nov5-first']}
              resultAt={captionAt('camera', 'false-triggers-2', 'firstRun')}
            />
          ),
          thirdRound: (
            <Test
              scene="camera"
              part="false-triggers"
              evidence={
                <Takes>
                  <Screen shot={SHOTS.evHandOnSite} date={early('pre-roll-early-label')} />
                  <Screen shot={SHOTS.evToyOnSite} date={early('pre-roll-early-label')} />
                  <>
                    <Clip shot={SHOTS.handVsToy} />
                    <SlotTag label={EVIDENCE.tracked} />
                  </>
                </Takes>
              }
              conditions={['false-triggers-toy-label']}
              results={['false-triggers-round3']}
              resultAt={captionAt('camera', 'false-triggers-4', 'thirdRound')}
              pass="false-triggers-round3"
            />
          ),
          // No clip of the banding survives: the "before" is a photo of the console that night; the "after" is the night clip.
          flicker: (
            <Test
              scene="camera"
              part="flicker"
              evidence={
                <Takes>
                  <>
                    <Photo src={IMAGES.flickerBefore} />
                    {/* Top right: the photo has the camera's own date at top left. */}
                    <Tag label={EVIDENCE.flickerBefore} at={4} style={{left: 'auto', right: 20, top: 20}} />
                  </>
                  <>
                    <Clip shot={SHOTS.nightHandAfter} />
                    <SlotTag label={EVIDENCE.after} />
                  </>
                </Takes>
              }
              conditions={[]}
              results={['flicker-smoothing', 'flicker-pwm-compare']}
              resultAt={captionAt('camera', 'flicker-2', 'flicker')}
            />
          ),
          // Simulated: the room light is switched on during the 9 Dec night event.
          dayNight: (
            <Test
              scene="camera"
              part="day-night"
              evidence={
                <>
                  <Clip shot={SHOTS.nightLightSwitch} push={0} />
                  <SlotTag label={night.note ?? ''} />
                </>
              }
              results={['day-night-result', 'day-night-rebuild']}
              // Once the light is on (see SHOTS.nightLightSwitch).
              resultAt={195}
            />
          ),
          unitTests: (
            <Test
              scene="camera"
              part="unit-tests"
              evidence={<Crop shot={SHOTS.evUnitTests} rect={UNIT_TESTS_TEXT} width={1056} fallback={card('camera', 'unit-tests-result').label} />}
              results={['unit-tests-result']}
              resultAt={captionAt('camera', 'unit-tests-2', 'unitTests')}
              pass="unit-tests-result"
            />
          ),
        }}
      />
      <Captions scene="camera" />
    </AbsoluteFill>
  );
};
