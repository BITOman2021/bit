import React from 'react';
import { Composition } from 'remotion';
import { GswReel, REEL_DUR } from './GswReel';
import { SceneSpotlight, SPOT_DUR } from './SceneSpotlight';

export const Root: React.FC = () => (
  <>
    <Composition id="GswReel" component={GswReel} durationInFrames={REEL_DUR} fps={30} width={1080} height={1920} defaultProps={{ bgm: true }} />
    <Composition id="Spot" component={SceneSpotlight} durationInFrames={SPOT_DUR} fps={30} width={1080} height={1920} />
  </>
);
