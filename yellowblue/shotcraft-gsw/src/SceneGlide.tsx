// Shot 2 (service reels) — steep-tilt-glide (video-shotcraft card), rotated for a vertical frame.
// The card's rule: the CAMERA IS FIXED (perspective, origin, tilt are constants the whole
// shot); only the page moves, sliding along its own 3D plane so posters pass the lens like
// train cars. Landscape version: rotateY(-60°), right edge near. Vertical version: rotateX(60°),
// bottom edge near, content enters big at the bottom and recedes upward into the vanishing
// point. Speed-proportional ghost trails (f-1.6/-3.2/-4.8), dark-to-light reveal over ~1.4s,
// slide curve bezier(0.3,0.12,0.72,0.9) whose tail slope never reaches zero.
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { C, FONT, Grain, alpha, clampOpt, ramp } from './common';

export const GLIDE_DUR = 120;

const PW = 900; // poster width on the panel
const PH = 1125;
const GAP = 90;
const TILT = 58; // within the card's 55–65° range
const SLIDE = Easing.bezier(0.3, 0.12, 0.72, 0.9);

export type GlideProps = { strip: string[]; kicker: string };

export const SceneGlide: React.FC<GlideProps> = ({ strip, kicker }) => {
  const frame = useCurrentFrame();
  const panelH = strip.length * (PH + GAP) + 400;
  const travel = (PH + GAP) * (strip.length - 1) + 1250; // ends with the last poster near the lens
  const yAt = (f: number) => 1500 - travel * interpolate(f, [0, GLIDE_DUR], [0, 1], { ...clampOpt, easing: SLIDE });
  const y = yAt(frame);
  const speed = Math.abs(yAt(frame) - yAt(frame - 1));
  const reveal = interpolate(frame, [0, 42], [0.7, 0], { ...clampOpt, easing: Easing.bezier(0.33, 0, 0.2, 1) });
  const kickIn = ramp(frame, 10, 16);
  const kickOut = 1 - ramp(frame, GLIDE_DUR - 14, 12);

  const Panel: React.FC<{ py: number; ghost?: number }> = ({ py, ghost }) => (
    <div style={{
      position: 'absolute', left: (1080 - PW) / 2, top: 0, width: PW, height: panelH,
      transform: `translateY(${py.toFixed(2)}px)`, opacity: ghost ?? 1, filter: ghost ? 'blur(3px)' : undefined,
    }}>
      {strip.map((f, i) => (
        <div key={`${f}-${i}`} style={{
          position: 'absolute', left: 0, top: i * (PH + GAP), width: PW, height: PH, overflow: 'hidden', borderRadius: 8,
          boxShadow: ghost ? undefined : '0 40px 90px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)',
        }}>
          <Img src={staticFile(`tex/${f}.jpg`)} style={{ width: '100%', height: '100%', display: 'block' }} />
        </div>
      ))}
    </div>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 60% at 50% 78%, #1a1f26 0%, ${C.bg} 70%)` }} />
      {/* Fixed camera: every value below is constant for the whole shot. */}
      <AbsoluteFill style={{ perspective: '1100px', perspectiveOrigin: '50% 34%' }}>
        <div style={{
          position: 'absolute', left: 0, top: 0, width: 1080, height: 1920,
          transform: `rotateX(${TILT}deg) rotateZ(-2deg)`, transformOrigin: '540px 1920px', transformStyle: 'preserve-3d',
        }}>
          {/* Ghost trail: past positions re-projected, opacity proportional to speed. */}
          {[1.6, 3.2, 4.8].map((lag, k) => (
            <Panel key={lag} py={yAt(frame - lag)} ghost={Math.min(0.22, speed / 260) * (1 - k * 0.3)} />
          ))}
          <Panel py={y} />
        </div>
      </AbsoluteFill>
      {/* Far-end falloff + dark-to-light reveal. */}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.bg} 0%, ${alpha(C.bg, 0.85)} 18%, ${alpha(C.bg, 0)} 46%)` }} />
      <AbsoluteFill style={{ background: `rgba(10,11,13,${reveal.toFixed(3)})` }} />
      {/* Kicker over the dark far end. */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', direction: 'rtl', opacity: kickIn * kickOut,
        transform: `translateY(${((1 - kickIn) * 24).toFixed(1)}px)`,
      }}>
        <div style={{ fontFamily: FONT.cinzel, fontSize: 28, letterSpacing: 10, color: C.gold2, direction: 'ltr' }}>GSW GUIDE</div>
        <div style={{ fontFamily: FONT.kufi, fontWeight: 700, fontSize: 72, color: C.ink, marginTop: 14 }}>{kicker}</div>
      </div>
      <Grain opacity={0.07} />
    </AbsoluteFill>
  );
};
