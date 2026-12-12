import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Crop} from '../components/Crop';
import {Footage, playRate} from '../components/Footage';
import {Pipeline} from '../components/Pipeline';
import {Clip, Photo, Screen, Stage, Test} from '../components/Test';
import {captionAt} from '../captions';
import {card} from '../copy';
import {FACTS} from '../facts';
import {EVIDENCE} from '../labels';
import {IMAGES, SHOTS, UNIT_TESTS_TEXT, type Shot} from '../media';
import {C, M, enter, mono} from '../theme';

/** A small tag inside the evidence slot, top left. */
const SlotTag: React.FC<{label: string}> = ({label}) => <Tag label={label} at={4} style={{left: 20, top: 20}} />;

/**
 * A recorder clip with a ruler of its own seconds: the clip already holds the time before the motion.
 * `motion` marks where the first motion was logged.
 */
const RulerClip: React.FC<{shot: Shot; tag: string; motion: {at: number; label: string}}> = ({shot, tag, motion}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  const [x0, perSecond, seconds] = [176, 196, 8];
  const at = (s: number) => x0 + s * perSecond;
  const now = shot.from + (frame / fps) * playRate(shot, durationInFrames, fps);
  return (
    <AbsoluteFill>
      <Footage shot={shot} push={0.03} />
      <Tag label={tag} at={6} style={{top: 136}} />
      <svg width="100%" height="100%" style={{position: 'absolute', ...enter(frame, 10)}}>
        <rect x={M} y={700} width={1728} height={140} rx={16} fill="rgba(8,13,16,0.8)" stroke={C.hairline} />
        <rect x={at(0)} y={768} width={motion.at * perSecond} height={16} rx={4} fill={C.cyan} opacity={0.35} />
        <line x1={at(0)} x2={at(seconds)} y1={776} y2={776} stroke={C.dim} strokeWidth={2} />
        {Array.from({length: seconds + 1}, (_, s) => (
          <g key={s}>
            <line x1={at(s)} x2={at(s)} y1={766} y2={786} stroke={C.dim} strokeWidth={2} />
            <text x={at(s)} y={822} textAnchor="middle" fontFamily={mono} fontSize={24} fill={C.dim}>
              {s} s
            </text>
          </g>
        ))}
        <line x1={at(motion.at)} x2={at(motion.at)} y1={722} y2={790} stroke={C.cyan} strokeWidth={3} />
        <text x={at(motion.at) + 16} y={746} fontFamily={mono} fontWeight={500} fontSize={24} fill={C.text}>
          {motion.label}
        </text>
        <line x1={at(now)} x2={at(now)} y1={756} y2={796} stroke={C.text} strokeWidth={3} />
      </svg>
    </AbsoluteFill>
  );
};

export const Camera: React.FC = () => {
  const c = (id: string) => card('camera', id);
  const night = c('pre-roll-night-label');
  const real = c('pre-roll-real-label');
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Beats
        scene="camera"
        parts={{
          intro: <Agenda scene="camera" />,
          pipeline: <Pipeline />,
          // How pre-roll works: the desk replay names each phase in its own status strip, pre-roll already in RAM, then motion.
          buffer: (
            <Stage>
              <Clip shot={SHOTS.ringBuffer} push={0} />
              <SlotTag label={c('detects-toy-label').label} />
            </Stage>
          ),
          // The toy gecko with the tracker's boxes. The replay's own status strip is cut off at the foot of the proxy;
          // the taller inner box crops just above it.
          detects: (
            <Stage>
              <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 24, overflow: 'hidden', border: `1px solid ${C.hairline}`}}>
                <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: '114%'}}>
                  <Footage shot={SHOTS.toyGecko} push={0.03} compact />
                </div>
                <SlotTag label={c('detects-toy-label').label} />
              </div>
            </Stage>
          ),
          latency: (
            <Test
              evidence={<Screen portrait shot={SHOTS.evLatency} date={c('latency-early-label').label} />}
              result={c('latency-result')}
              resultAt={captionAt('camera', 'latency-2', 'latency')}
            />
          ),
          // The night hand clip, then a real trigger in the enclosure: the gecko is resting on the rail when the clip starts.
          preRoll: <RulerClip shot={SHOTS.nightHandRuler} tag={night.note ?? ''} motion={{at: FACTS.nightPreRoll, label: night.label}} />,
          preRollReal: <RulerClip shot={SHOTS.geckoEvent} tag={real.note ?? ''} motion={{at: FACTS.geckoPreRoll, label: real.label}} />,
          firstRun: (
            <Test
              evidence={<Clip shot={SHOTS.evFirstRun} push={0} />}
              result={c('false-triggers-nov5-first')}
              resultAt={captionAt('camera', 'false-triggers-2', 'firstRun')}
            />
          ),
          thirdRound: (
            <Test
              evidence={
                <>
                  <Clip shot={SHOTS.handVsToy} />
                  <SlotTag label={c('false-triggers-toy-label').label} />
                </>
              }
              result={c('false-triggers-round3')}
              resultAt={captionAt('camera', 'false-triggers-4', 'thirdRound')}
              tone="pass"
            />
          ),
          // No clip of the banding survives: the "before" is a photo of the console that night; the "after" is the night clip.
          flickerBefore: (
            <Test
              evidence={
                <>
                  <Photo src={IMAGES.flickerBefore} />
                  {/* Top right: the photo has the camera's own date at top left. */}
                  <Tag label={EVIDENCE.flickerBefore} at={4} style={{left: 'auto', right: 20, top: 20}} />
                </>
              }
            />
          ),
          flickerAfter: (
            <Test
              evidence={
                <>
                  <Clip shot={SHOTS.nightHandAfter} />
                  <SlotTag label={EVIDENCE.after} />
                </>
              }
              result={c('flicker-pwm-compare')}
              resultAt={12}
            />
          ),
          // Simulated: the room light is switched on during the 9 Dec night event.
          dayNight: (
            <Test
              evidence={
                <>
                  <Clip shot={SHOTS.nightLightSwitch} push={0} />
                  <SlotTag label={night.note ?? ''} />
                </>
              }
              result={c('day-night-result')}
              // As the light comes on (see SHOTS.nightLightSwitch).
              resultAt={228}
            />
          ),
          unitTests: (
            <Test
              evidence={<Crop shot={SHOTS.evUnitTests} rect={UNIT_TESTS_TEXT} width={1056} fallback={c('unit-tests-result').label} />}
              result={c('unit-tests-result')}
              resultAt={captionAt('camera', 'unit-tests-2', 'unitTests')}
              tone="pass"
            />
          ),
        }}
      />
      <Captions scene="camera" />
    </AbsoluteFill>
  );
};
