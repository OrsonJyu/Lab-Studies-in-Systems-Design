import React from 'react';
import {AbsoluteFill, Series} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Crop} from '../components/Crop';
import {Sfx} from '../components/Sound';
import {Spot, type Ring, type View} from '../components/Spot';
import {card, cards, placeholder} from '../copy';
import {PAGE, SHOTS, THERMAL_LIVE_HEATMAP, type Shot} from '../media';
import {C} from '../theme';

// Areas of the camera console, in recording pixels (screens/camera-console.mp4).
const CAMERA_BUTTONS = [1136, 252, 740, 42] as const;
const LIVE_VIEW = [54, 168, 1052, 588] as const;
const TIMELINE = [36, 816, 1848, 222] as const;
const CLIP_DIALOG = [480, 364, 960, 416] as const;
// Areas of the Hiding page (screens/hiding-habitat.mp4).
const SCALE_AND_HEATER = [646, 692, 1230, 352] as const;
const CLIMATE_HISTORY = [40, 470, 1840, 610] as const;

const HIDING_RINGS: Ring[] = [
  {from: 24, to: 106, rect: SCALE_AND_HEATER},
  {from: 124, rect: CLIMATE_HISTORY},
];

const WIDE: View = {at: 0, x: 0, y: 0, z: 1};
const SWITCHER: View = {at: 0, x: 158, y: 20, z: 1.09};
const LIVE: View = {at: 0, x: 0, y: 60, z: 1.12};
/** Slides the page up so the timeline clears the captions. */
const LOWER: View = {at: 0, x: 0, y: 280, z: 1};
const DIALOG: View = {at: 0, x: 300, y: 190, z: 1.3};

type Take = {frames: number; shot: Shot; views: View[]; rings?: Ring[]; step: number};

/** The console walk-through: cuts land on the live in-points, so loading frames never show. */
const CONSOLE: Take[] = [
  {frames: 177, shot: SHOTS.consoleOpen, views: [WIDE, {...SWITCHER, at: 130}], step: 0},
  {frames: 45, shot: SHOTS.consoleCamera1, views: [SWITCHER], rings: [{from: 4, rect: CAMERA_BUTTONS}], step: 1},
  {frames: 96, shot: SHOTS.consoleCamera2, views: [SWITCHER], rings: [{from: -30, rect: CAMERA_BUTTONS}], step: 1},
  {frames: 156, shot: SHOTS.consoleCamera3, views: [SWITCHER, {...LIVE, at: 8}], rings: [{from: 14, rect: LIVE_VIEW}], step: 1},
  {frames: 141, shot: SHOTS.consoleTimeline, views: [LIVE, {...LOWER, at: 4}], rings: [{from: 16, rect: TIMELINE}], step: 2},
  {frames: 105, shot: SHOTS.consoleClip, views: [LOWER, {...DIALOG, at: 8}], rings: [{from: 22, rect: CLIP_DIALOG}], step: 2},
  {frames: 72, shot: SHOTS.consoleAllClips, views: [{...DIALOG, y: 96}], step: 2},
];

/** A quiet click as each spotlight ring lands (rings already on screen at the cut make none). */
const Clicks: React.FC<{rings?: Ring[]}> = ({rings = []}) => (
  <>
    {rings
      .filter((ring) => ring.from >= 0)
      .map((ring) => (
        <Sfx key={ring.from} name="click" at={ring.from + 6} />
      ))}
  </>
);

const StepTag: React.FC<{n: number}> = ({n}) => {
  const step = cards('how-to-use', 'step')[n];
  return <Tag label={step.number ?? ''} note={step.label} />;
};

export const HowToUse: React.FC = () => {
  const speed = card('how-to-use', 'label');
  const thermalStep = cards('how-to-use', 'step')[4];
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Beats
        scene="how-to-use"
        parts={{
          console: (
            <Series>
              {CONSOLE.map((take, i) => (
                <Series.Sequence key={i} durationInFrames={take.frames}>
                  <Spot shot={take.shot} views={take.views} rings={take.rings} page={PAGE.console} />
                  <Clicks rings={take.rings} />
                  <StepTag n={take.step} />
                </Series.Sequence>
              ))}
            </Series>
          ),
          // The thermal page's controls are Chinese, so only the heatmap itself is shown until an English page is recorded.
          thermalPage: (
            <AbsoluteFill style={{backgroundColor: C.bg, alignItems: 'center'}}>
              <Crop shot={SHOTS.thermalLive} rect={THERMAL_LIVE_HEATMAP} width={840} fallback={placeholder('how-to-use', 1).what} style={{marginTop: 150}} />
              <Tag label={thermalStep.number ?? ''} note={`${thermalStep.label} · ${thermalStep.note}`} />
            </AbsoluteFill>
          ),
          hiding: (
            <AbsoluteFill>
              <Spot
                shot={SHOTS.hidingPage}
                page={PAGE.hiding}
                views={[WIDE, {at: 14, x: 0, y: 250, z: 1}, {at: 112, x: 0, y: 200, z: 1}]}
                rings={HIDING_RINGS}
              />
              <Clicks rings={HIDING_RINGS} />
              <StepTag n={5} />
              <Tag label={speed.label} note={speed.note} at={10} style={{left: 336}} />
            </AbsoluteFill>
          ),
        }}
      />
      <Captions scene="how-to-use" />
    </AbsoluteFill>
  );
};
