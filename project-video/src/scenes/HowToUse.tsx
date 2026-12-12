import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Crop} from '../components/Crop';
import {Sfx} from '../components/Sound';
import {Spot, type Ring, type View} from '../components/Spot';
import {card} from '../copy';
import {EVIDENCE} from '../labels';
import {PAGE, SHOTS, THERMAL_LIVE_PAGE, type Shot} from '../media';
import {C} from '../theme';

// Areas of the camera console, in recording pixels (screens/camera-console.mp4).
const TIMELINE = [36, 816, 1848, 222] as const;
const CLIP_DIALOG = [480, 364, 960, 416] as const;
const WIDE: View = {x: 0, y: 0, z: 1};
/** Slides the page up so the timeline clears the captions. */
const LOWER: View = {x: 0, y: 280, z: 1};
const DIALOG: View = {x: 300, y: 190, z: 1.3};

/** One step of the walk-through: one take of the console, one slow push at most, one ring on what the step is about. */
const Step: React.FC<{id: string; shot: Shot; from: View; to?: View; ring?: Ring}> = ({id, shot, from, to, ring}) => {
  const step = card('how-to-use', id);
  return (
    <AbsoluteFill>
      <Spot shot={shot} from={from} to={to} rings={ring ? [ring] : []} page={PAGE.console} />
      {/* A quiet click as the ring lands. */}
      {ring ? <Sfx name="click" at={ring.from + 6} /> : null}
      <Tag label={step.number ?? ''} note={step.label} />
    </AbsoluteFill>
  );
};

export const HowToUse: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="how-to-use"
      parts={{
        console: <Step id="step-console" shot={SHOTS.consoleOpen} from={WIDE} to={{x: 54, y: 10, z: 1.06}} />,
        timeline: <Step id="step-timeline" shot={SHOTS.consoleTimeline} from={LOWER} ring={{from: 2, rect: TIMELINE}} />,
        clip: <Step id="step-clip" shot={SHOTS.consoleClip} from={{x: 203, y: 135, z: 1.15}} to={DIALOG} ring={{from: 12, rect: CLIP_DIALOG}} />,
        // The thermal page as it is, Chinese labels and all (the owner accepted that for this page).
        thermal: (
          <AbsoluteFill style={{backgroundColor: C.bg, alignItems: 'center'}}>
            <Crop shot={SHOTS.thermalLivePage} rect={THERMAL_LIVE_PAGE} width={1728} fallback={card('how-to-use', 'step-thermal').label} style={{marginTop: 136}} />
            <Tag label={card('how-to-use', 'step-thermal').number ?? ''} note={EVIDENCE.thermalLive} />
          </AbsoluteFill>
        ),
      }}
    />
    <Captions scene="how-to-use" />
  </AbsoluteFill>
);
