// Shot 3 — logo-shrink-wordmark-lockup (video-shotcraft card, adapted to 1080x1920 + GSW).
// A frame-filling gold ring + the GSW emblem collapse 5.4x → 1x with a 6% overshoot brake,
// the ring heals into the emblem's soft edge, the emblem yields upward (vertical lockup),
// the Latin wordmark letters stagger in, the Arabic name rises word by word (never letter by
// letter, so Arabic joining stays intact), then the tagline and real contact line, then a hold.
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { C, EASE, FONT, Grain, alpha, clampOpt, ramp } from './common';

export const LOCK_DUR = 150;
const D = 132; // card timeline length; t = frame / D, hold runs past t = 1

const WORD = 'GLOBAL SNOW WING';
const AR = ['الجناح', 'الثلجي', 'العالمية'];
const inOutCubic = Easing.bezier(0.65, 0, 0.35, 1);
const outCubic = Easing.bezier(0.33, 1, 0.68, 1);

export type LockProps = { service?: { num: string; name: string } };

export const SceneLockup: React.FC<LockProps> = ({ service }) => {
  const frame = useCurrentFrame();
  const t = frame / D;

  const shrink = interpolate(t, [0.02, 0.28], [5.4, 1], { ...clampOpt, easing: inOutCubic });
  const brake = t > 0.26 && t < 0.37 ? Math.sin(((t - 0.26) / 0.11) * Math.PI) * 0.06 : 0;
  const scale = shrink * (1 + brake);
  const heal = interpolate(t, [0.1, 0.28], [0, 1], clampOpt);
  const shift = interpolate(t, [0.34, 0.47], [0, -170], { ...clampOpt, easing: inOutCubic });
  const shock = interpolate(t, [0.26, 0.42], [0, 1], clampOpt);

  const letterStagger = (0.7 - 0.46) / WORD.length;
  const tagIn = interpolate(t, [0.72, 0.84], [0, 1], clampOpt);
  const contactIn = ramp(frame, 112, 14);
  const hold = 1 + 0.008 * ramp(frame, 120, 30, EASE.smooth); // tiny settle push, no drift after

  const EMB_W = 640;
  const EMB_H = (EMB_W * 660) / 900;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 45% at 50% 42%, ${alpha('#1d232b', 1)} 0%, ${C.bg} 70%)` }} />
      <AbsoluteFill style={{ transform: `scale(${hold})` }}>
        {/* Emblem group: centre at (540, 900) before yielding upward. */}
        <div style={{ position: 'absolute', left: 540, top: 900 + shift, width: 0, height: 0 }}>
          {/* Shockwave ring at the brake. */}
          {shock > 0 && shock < 1 ? (
            <div style={{
              position: 'absolute', left: -380 * (0.7 + shock), top: -380 * (0.7 + shock), width: 760 * (0.7 + shock), height: 760 * (0.7 + shock),
              borderRadius: '50%', border: `2px solid ${alpha(C.gold2, 0.6 * (1 - shock))}`,
            }} />
          ) : null}
          <div style={{ position: 'absolute', left: 0, top: 0, transform: `scale(${scale})` }}>
            {/* Performance state: gold neon ring that heals into the emblem. */}
            <div style={{
              position: 'absolute', left: -360, top: -360, width: 720, height: 720, borderRadius: '50%',
              border: `${(6 - 4 * heal).toFixed(2)}px solid ${C.gold2}`,
              boxShadow: `0 0 ${(40 * (1 - heal)).toFixed(1)}px ${alpha(C.gold, 0.7)}, inset 0 0 ${(30 * (1 - heal)).toFixed(1)}px ${alpha(C.gold, 0.5)}`,
              opacity: 1 - heal,
            }} />
            {/* Standard state: the real GSW emblem, edges feathered into the background. */}
            <Img src={staticFile('tex/emblem-clean.png')} style={{
              position: 'absolute', left: -EMB_W / 2, top: -EMB_H / 2, width: EMB_W, height: EMB_H, opacity: heal,
              WebkitMaskImage: 'radial-gradient(ellipse 56% 58% at 50% 50%, #000 75%, transparent 100%)',
              maskImage: 'radial-gradient(ellipse 56% 58% at 50% 50%, #000 75%, transparent 100%)',
            }} />
          </div>
        </div>

        {/* Latin wordmark: letter stagger (Latin only). */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1030, textAlign: 'center', fontFamily: FONT.cinzel, fontSize: 62, letterSpacing: 10, color: C.gold2, whiteSpace: 'pre' }}>
          {WORD.split('').map((ch, i) => {
            const p = interpolate(t, [0.46 + i * letterStagger, 0.56 + i * letterStagger], [0, 1], { ...clampOpt, easing: outCubic });
            return <span key={i} style={{ display: 'inline-block', opacity: p, transform: `translateY(${((1 - p) * 10).toFixed(2)}px)` }}>{ch}</span>;
          })}
        </div>
        <div style={{ position: 'absolute', left: 260, right: 260, top: 1126, height: 1, background: alpha(C.gold, 0.6 * tagIn) }} />

        {/* Arabic name: word-by-word rise, RTL. */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1150, direction: 'rtl', textAlign: 'center', fontFamily: FONT.kufi, fontWeight: 700, fontSize: 76, color: C.ink }}>
          {AR.map((w, i) => {
            const p = ramp(frame, 84 + i * 6, 14);
            return <span key={w} style={{ display: 'inline-block', margin: '0 12px', opacity: p, transform: `translateY(${((1 - p) * 24).toFixed(1)}px)` }}>{w}</span>;
          })}
        </div>

        <div style={{ position: 'absolute', left: 0, right: 0, top: 1300, textAlign: 'center', fontFamily: FONT.cinzel, fontSize: 32, letterSpacing: 12, color: C.gold, opacity: tagIn }}>
          WE BUILD YOUR VISION
        </div>

        {service ? (
          <div style={{ position: 'absolute', left: 0, right: 0, top: 1372, textAlign: 'center', opacity: tagIn, transform: `translateY(${((1 - tagIn) * 12).toFixed(1)}px)` }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 22, padding: '10px 34px', border: `1.5px solid ${alpha(C.gold, 0.7)}`, direction: 'rtl' }}>
              <span style={{ fontFamily: FONT.kufi, fontWeight: 700, fontSize: 40, color: C.ink }}>{service.name}</span>
              <span style={{ fontFamily: FONT.cinzel, fontSize: 30, color: C.gold2, direction: 'ltr' }}>{service.num} / 05</span>
            </span>
          </div>
        ) : null}
        <div style={{ position: 'absolute', left: 0, right: 0, top: service ? 1530 : 1480, textAlign: 'center', opacity: contactIn, transform: `translateY(${((1 - contactIn) * 16).toFixed(1)}px)` }}>
          <div style={{ fontFamily: FONT.cinzel, fontSize: 64, color: C.gold2, direction: 'ltr' }}>+968 9508 7873</div>
          <div style={{ fontFamily: FONT.plex, fontSize: 32, color: alpha(C.ink, 0.85), marginTop: 18, direction: 'ltr' }}>@gsw.oman  ·  snow.wing.oman@gmail.com</div>
        </div>
      </AbsoluteFill>
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};
