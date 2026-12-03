import React from 'react';
import { Composition } from 'remotion';
import { GswReel, REEL_DUR } from './GswReel';
import { ServiceReel, SERVICE_DUR } from './ServiceReel';
import { SERVICES } from './services';

export const Root: React.FC = () => (
  <>
    <Composition id="GswReel" component={GswReel} durationInFrames={REEL_DUR} fps={30} width={1080} height={1920} defaultProps={{ bgm: true }} />
    {SERVICES.map((s) => (
      <Composition key={s.id} id={s.id} component={ServiceReel} durationInFrames={SERVICE_DUR} fps={30} width={1080} height={1920} defaultProps={{ id: s.id, bgm: true }} />
    ))}
  </>
);
