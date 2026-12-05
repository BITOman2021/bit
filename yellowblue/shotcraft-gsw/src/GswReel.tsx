// GSW × Video Shotcraft test reel: spotlight-hero-card → deck-deal-flyin → logo lockup.
// `bgm` input prop renders the same timeline with or without music (two deliverables).
import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from 'remotion';
import { FontFaces } from './common';
import { SceneSpotlight, SPOT_DUR } from './SceneSpotlight';
import { SceneDeck, DECK_DUR } from './SceneDeck';
import { SceneLockup, LOCK_DUR } from './SceneLockup';

const A = SPOT_DUR;
const B = A + DECK_DUR;
export const REEL_DUR = B + LOCK_DUR;
export const BGM_START_S = 0; // music offset in seconds (no beat-grid analysis yet)

export const GswReel: React.FC<{ bgm: boolean }> = ({ bgm }) => (
  <AbsoluteFill style={{ backgroundColor: '#0d1013' }}>
    <FontFaces />
    <Sequence durationInFrames={SPOT_DUR}><SceneSpotlight /></Sequence>
    <Sequence from={A} durationInFrames={DECK_DUR}><SceneDeck /></Sequence>
    <Sequence from={B} durationInFrames={LOCK_DUR}><SceneLockup /></Sequence>
    {bgm ? (
      <Audio
        src={staticFile('audio/house-vibez.mp3')}
        startFrom={Math.round(BGM_START_S * 30)}
        volume={(f) => 0.55 * interpolate(f, [0, 12, REEL_DUR - 42, REEL_DUR], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
      />
    ) : null}
  </AbsoluteFill>
);
