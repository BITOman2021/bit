// One reel per GSW service: spotlight on the service poster → glide past its guide posters → lockup.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from 'remotion';
import { FontFaces } from './common';
import { SceneSpotlight, SPOT_DUR } from './SceneSpotlight';
import { SceneGlide, GLIDE_DUR } from './SceneGlide';
import { SceneLockup, LOCK_DUR } from './SceneLockup';
import { SERVICES, wallFor } from './services';

export const SERVICE_DUR = SPOT_DUR + GLIDE_DUR + LOCK_DUR;

export const ServiceReel: React.FC<{ id: string; bgm: boolean }> = ({ id, bgm }) => {
  const s = SERVICES.find((x) => x.id === id) ?? SERVICES[0];
  return (
    <AbsoluteFill style={{ backgroundColor: '#0d1013' }}>
      <FontFaces />
      <Sequence durationInFrames={SPOT_DUR}><SceneSpotlight hero={s.hero} wall={wallFor(s.hero)} note={s.note} /></Sequence>
      <Sequence from={SPOT_DUR} durationInFrames={GLIDE_DUR}><SceneGlide strip={s.strip} kicker={s.kicker} /></Sequence>
      <Sequence from={SPOT_DUR + GLIDE_DUR} durationInFrames={LOCK_DUR}><SceneLockup service={{ num: s.num, name: s.name }} /></Sequence>
      {bgm ? (
        <Audio
          src={staticFile('audio/house-vibez.mp3')}
          startFrom={Math.round(s.bgmStart * 30)}
          volume={(f) => 0.55 * interpolate(f, [0, 12, SERVICE_DUR - 42, SERVICE_DUR], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
        />
      ) : null}
    </AbsoluteFill>
  );
};
