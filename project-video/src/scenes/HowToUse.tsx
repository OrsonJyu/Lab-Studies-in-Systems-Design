import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Crop} from '../components/Crop';
import {Sfx} from '../components/Sound';
import {Spot, type Rect, type Take} from '../components/Spot';
import {card} from '../copy';
import {EVIDENCE} from '../labels';
import {PAGE, SHOTS, THERMAL_LIVE_PAGE} from '../media';
import {C, ramp} from '../theme';
import {BEATS, CONSOLE_STEPS} from '../timing';

/**
 * The console walk-through, one shot of the 11 Dec recording (screens/README.md lists what happens when). Each step
 * has its card, the area the highlight glides to, when the highlight leaves for it (frames into the step: a dialog
 * has to open first), and the seconds of the recording it plays. Time skips where the recording waits or loads.
 */
const STEPS: {id: string; rect: Rect; after: number; takes: [from: number, to: number][]}[] = [
  {id: 'step-console', rect: [42, 96, 1074, 702], after: 8, takes: [[1.6, 5.4]]},
  // Camera 02 comes up at 11.2 s, camera 03 at 15.5 s; the step starts just before the first.
  {id: 'step-live', rect: [1136, 252, 740, 42], after: 0, takes: [[10.95, 13.0], [14.65, 16.6]]},
  // No zoom on the strip: the usage figures were high while this was recorded.
  {id: 'step-board-strip', rect: [1136, 146, 740, 92], after: 0, takes: [[16.6, 20.6]]},
  {id: 'step-timeline', rect: [36, 816, 1848, 222], after: 0, takes: [[20.6, 23.7]]},
  // The clip opens at 24.1 s. The list of saved clips opens from 37.0 s; its step starts with the list already coming up.
  {id: 'step-clip', rect: [480, 364, 960, 416], after: 12, takes: [[23.7, 27.3]]},
  {id: 'step-all-clips', rect: [480, 108, 960, 926], after: 4, takes: [[37.3, 41.5]]},
];
const stepEnd = (i: number) => CONSOLE_STEPS[i + 1] ?? BEATS['how-to-use'].console;
/** A step's takes share its frames in proportion to their length. */
const TAKES: Take[] = STEPS.flatMap((step, i) => {
  const seconds = step.takes.reduce((sum, [from, to]) => sum + to - from, 0);
  return step.takes.map(([from, to]) => ({from, to, frames: ((stepEnd(i) - CONSOLE_STEPS[i]) * (to - from)) / seconds}));
});
const MARKS = STEPS.map((step, i) => ({at: CONSOLE_STEPS[i] + step.after, rect: step.rect}));
/** The page slides up once, as the walk-through reaches the timeline, so the timeline clears the captions. */
const VIEWS = [
  {at: 0, x: 0, y: 0, z: 1},
  {at: CONSOLE_STEPS[3] - 30, x: 0, y: 200, z: 1},
];

const stepLabel = (id: string) => `${card('how-to-use', id).number} · ${card('how-to-use', id).label}`;

const Console: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Spot src={SHOTS.console.src} takes={TAKES} views={VIEWS} marks={MARKS} page={PAGE.console} />
      {/* A quiet click as the highlight lands on each new area. */}
      {MARKS.slice(1).map((mark) => (
        <Sfx key={mark.at} name="click" at={mark.at + 6} />
      ))}
      {STEPS.map((step, i) => (
        <div key={step.id} style={{opacity: ramp(frame, CONSOLE_STEPS[i], 8) - (i + 1 < STEPS.length ? ramp(frame, stepEnd(i) - 6, 6) : 0)}}>
          <Tag label={stepLabel(step.id)} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

export const HowToUse: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="how-to-use"
      parts={{
        console: <Console />,
        // The thermal page as it is, Chinese labels and all (the owner accepted that for this page).
        thermal: (
          <AbsoluteFill style={{backgroundColor: C.bg, alignItems: 'center'}}>
            <Crop shot={SHOTS.thermalLivePage} rect={THERMAL_LIVE_PAGE} width={1728} fallback={card('how-to-use', 'step-thermal').label} style={{marginTop: 136}} />
            <Tag label={stepLabel('step-thermal')} note={EVIDENCE.thermalLive} />
          </AbsoluteFill>
        ),
      }}
    />
    <Captions scene="how-to-use" />
  </AbsoluteFill>
);
