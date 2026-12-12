import React from 'react';
import {AbsoluteFill, Series} from 'remotion';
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
const CAMERA_BUTTONS = [1136, 252, 740, 42] as const;
const TIMELINE = [36, 816, 1848, 222] as const;
const CLIP_DIALOG = [480, 364, 960, 416] as const;
const WIDE: View = {at: 0, x: 0, y: 0, z: 1};
const SWITCHER: View = {at: 0, x: 158, y: 20, z: 1.09};
/** Slides the page up so the timeline clears the captions. */
const LOWER: View = {at: 0, x: 0, y: 280, z: 1};
const DIALOG: View = {at: 0, x: 300, y: 190, z: 1.3};

type Take = {frames: number; shot: Shot; views: View[]; rings?: Ring[]; step: string};

/**
 * The console walk-through: cuts land on the live in-points, so loading frames never show. The takes add up to the
 * `console` beat, and each group of takes lasts as long as the caption it goes with.
 */
const CONSOLE: Take[] = [
  {frames: 132, shot: SHOTS.consoleOpen, views: [WIDE, {...SWITCHER, at: 96}], step: 'step-console'},
  {frames: 45, shot: SHOTS.consoleCamera1, views: [SWITCHER], rings: [{from: 4, rect: CAMERA_BUTTONS}], step: 'step-live'},
  {frames: 75, shot: SHOTS.consoleCamera2, views: [SWITCHER], rings: [{from: -30, rect: CAMERA_BUTTONS}], step: 'step-live'},
  // The board strip, top right. No ring and no zoom: the usage figures were high while this was recorded.
  {frames: 120, shot: SHOTS.consoleBoard, views: [SWITCHER], step: 'step-board-strip'},
  {frames: 120, shot: SHOTS.consoleTimeline, views: [SWITCHER, {...LOWER, at: 4}], rings: [{from: 16, rect: TIMELINE}], step: 'step-timeline'},
  {frames: 90, shot: SHOTS.consoleClip, views: [LOWER, {...DIALOG, at: 8}], rings: [{from: 22, rect: CLIP_DIALOG}], step: 'step-timeline'},
  {frames: 60, shot: SHOTS.consoleAllClips, views: [{...DIALOG, y: 96}], step: 'step-timeline'},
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

const StepTag: React.FC<{id: string; note?: boolean}> = ({id, note}) => {
  const step = card('how-to-use', id);
  return <Tag label={step.number ?? ''} note={note ? `${step.label} · ${step.note}` : step.label} />;
};

export const HowToUse: React.FC = () => (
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
                <StepTag id={take.step} />
              </Series.Sequence>
            ))}
          </Series>
        ),
        // The thermal page as it is, Chinese labels and all (the owner accepted that for this page).
        thermal: (
          <AbsoluteFill style={{backgroundColor: C.bg, alignItems: 'center'}}>
            <Crop shot={SHOTS.thermalLivePage} rect={THERMAL_LIVE_PAGE} width={1728} fallback={card('how-to-use', 'step-thermal').label} style={{marginTop: 136}} />
            <StepTag id="step-thermal" note />
            <Tag label={EVIDENCE.thermalLive} at={8} style={{left: 'auto', right: 120, top: 150}} />
          </AbsoluteFill>
        ),
      }}
    />
    <Captions scene="how-to-use" />
  </AbsoluteFill>
);
