import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Captions} from '../components/Captions';
import {Still} from '../components/Footage';
import {card, copy} from '../copy';
import {IMAGES} from '../media';
import {C, M, enter, type} from '../theme';

/** Cover image with a slow push-in; title, course line and names arrive in layers. */
export const Title: React.FC = () => {
  const frame = useCurrentFrame();
  const [title, course] = copy('title').captions.find((c) => c.id === 'project-title')!.text.split('\n');
  const names = card('title', 'team-credit').value;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Still src={IMAGES.coverServer} push={0.06} position="50% 42%" />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(to right, rgba(8,13,16,0.94) 0%, rgba(8,13,16,0.72) 46%, rgba(8,13,16,0.18) 100%), radial-gradient(ellipse at center, rgba(8,13,16,0) 45%, rgba(8,13,16,0.8) 100%)',
        }}
      />
      <AbsoluteFill style={{justifyContent: 'center', paddingLeft: M, paddingRight: M, paddingBottom: 96}}>
        <div style={{...type.eyebrow, fontSize: 28, color: C.cyan, ...enter(frame, 10)}}>{course}</div>
        <div style={{...type.title, fontSize: 136, maxWidth: 1300, marginTop: 24, ...enter(frame, 16, 18, 24)}}>{title}</div>
        <div style={{...type.body, fontSize: 36, color: C.dim, marginTop: 40, ...enter(frame, 46)}}>{names}</div>
      </AbsoluteFill>
      <Captions scene="title" />
    </AbsoluteFill>
  );
};
