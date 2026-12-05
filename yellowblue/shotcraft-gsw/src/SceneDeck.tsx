// Shot 2 — deck-deal-flyin (video-shotcraft card, adapted to 1080x1920 + GSW).
// A physical pile of 18 real GSW posters sits on a dark brushed-graphite table beside a
// dark board. Low oblique orbit around the pile → anticipation beat (pile presses 48px,
// top card pulls back 30px) → posters are dealt into the board grid with a hard-accelerating
// cadence (cue_k = 36 + 4k − 0.0792·k(k−1)) → camera chases the deal down the board, rising
// and tilting into a runway overhead view → full-board hold with the Arabic headline.
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { C, EASE, FONT, Grain, alpha, clampOpt, hermite, ramp } from './common';

export const DECK_DUR = 150;

const FILES = ['gsw-2', 'gsw-3', 'gsw-4', 'gsw-5', 'gsw-6', 's6-1', 'chk-1', 'chk-2', 'chk-3', 'chk-4', 'chk-5', 'chk-6', 's6-2', 's6-3', 's7-1', 's7-2', 's7-3', 's7-4'];
const CW = 300;
const CH = 375;
const XS = [54, 390, 726];
const Y0 = 120;
const STEP = 411;
const N = FILES.length;
const BOARD_W = 1080;
const BOARD_H = Y0 + Math.ceil(N / 3) * STEP + 40;

const PILE = { x: 1150, y: 160 };
const PILE_CX = PILE.x + CW / 2;
const PILE_CY = PILE.y + CH / 2;
const DEAL_START = 36;
const STACK_STEP = 3;
const HOVER_H = 40;
const SETTLE_EASE = Easing.bezier(0.3, 0, 0.25, 1.15);
const DIVE_EASE = Easing.bezier(0.3, 0, 0.2, 1);
const ANT = { from: 26, to: 36, pileDown: 48, topPull: 30 };

const grid = FILES.map((file, k) => ({
  file,
  x: XS[k % 3],
  y: Y0 + Math.floor(k / 3) * STEP,
  cue: DEAL_START + 4 * k - 0.0792 * k * (k - 1),
  px: PILE.x + (((k * 7) % 9) - 4) * 2,
  py: PILE.y + (((k * 5) % 7) - 3) * 2,
  protZ: ((k * 11) % 7) - 3,
  pz: (N - k) * STACK_STEP,
}));

type Cam = { cx: number; cy: number; zoom: number; rotX: number; rotY: number; rotZ: number; persp: number; sy: number };
const ANCHORS: (Cam & { frame: number })[] = [
  { frame: 0, cx: PILE_CX - 30, cy: PILE_CY + 60, zoom: 1.7, rotX: 48, rotY: -30, rotZ: 9, persp: 1100, sy: 0 },
  { frame: 30, cx: PILE_CX + 10, cy: PILE_CY + 40, zoom: 1.6, rotX: 42, rotY: 24, rotZ: -6, persp: 1100, sy: 0 },
  { frame: 62, cx: 640, cy: 780, zoom: 0.85, rotX: 22, rotY: 0, rotZ: 2, persp: 1700, sy: 0 },
  { frame: 86, cx: 560, cy: 1500, zoom: 0.62, rotX: 36, rotY: -4, rotZ: -6, persp: 2500, sy: -120 },
  { frame: 110, cx: 540, cy: 1720, zoom: 0.52, rotX: 48, rotY: -4, rotZ: -14, persp: 3300, sy: -260 },
  { frame: 150, cx: 540, cy: 1730, zoom: 0.528, rotX: 48, rotY: -4, rotZ: -14, persp: 3300, sy: -260 },
];
const PARAMS: (keyof Cam)[] = ['cx', 'cy', 'zoom', 'rotX', 'rotY', 'rotZ', 'persp', 'sy'];
const CURVES = Object.fromEntries(PARAMS.map((p) => [p, hermite(ANCHORS.map((k) => k.frame), ANCHORS.map((k) => k[p]))])) as Record<keyof Cam, (x: number) => number>;
const camAt = (f: number): Cam => Object.fromEntries(PARAMS.map((p) => [p, CURVES[p](f)])) as Cam;

const BRUSH = (() => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='640'><filter id='b' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.0018 0.62' numOctaves='3' seed='11' stitchTiles='stitch'/><feColorMatrix type='matrix' values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.4 0.4 0.4 0 -0.5'/></filter><rect width='100%' height='100%' filter='url(#b)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
})();
const T = 4000;

export const SceneDeck: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = camAt(frame);
  const lightUp = interpolate(frame, [34, 64], [0, 1], { ...clampOpt, easing: Easing.bezier(0.5, 0, 0.6, 1) });
  const holeR = 3400 * lightUp;
  const feather = 500 + 900 * lightUp;
  const fog = ramp(frame, 80, 34, EASE.smooth);
  const antT = interpolate(frame, [ANT.from, ANT.to], [0, 1], { ...clampOpt, easing: Easing.out(Easing.quad) });

  const tableBg = [
    `radial-gradient(${900 + 1200 * lightUp}px ${700 + 1500 * lightUp}px at ${T + PILE_CX - 500 * lightUp}px ${T + PILE_CY + 900 * lightUp}px, rgba(235,226,205,${0.2 - 0.08 * lightUp}), rgba(220,210,190,0.05) 45%, transparent 70%)`,
    `linear-gradient(104deg, transparent ${T + PILE_CX - 1600}px, rgba(226,220,200,0.07) ${T + PILE_CX - 500}px, rgba(244,238,222,0.11) ${T + PILE_CX}px, rgba(226,220,200,0.05) ${T + PILE_CX + 600}px, transparent ${T + PILE_CX + 1800}px)`,
    `${BRUSH} 0 0 / 640px 640px repeat`,
    'linear-gradient(115deg, #1a1c1f 0%, #23252a 30%, #17191c 56%, #1f2125 80%, #131518 100%)',
  ].join(', ');

  const titleIn1 = ramp(frame, 100, 16);
  const titleIn2 = ramp(frame, 108, 16);
  const labelIn = ramp(frame, 92, 12);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#0b0c0e' }}>
      <AbsoluteFill style={{ transform: `translateY(${cam.sy.toFixed(2)}px)` }}>
        <div style={{ position: 'absolute', inset: 0, perspective: `${(cam.persp * cam.zoom).toFixed(2)}px`, perspectiveOrigin: '540px 960px' }}>
          <div style={{
            position: 'absolute', width: BOARD_W, height: BOARD_H, zoom: cam.zoom,
            transform: `translate(${(540 / cam.zoom - cam.cx).toFixed(3)}px, ${(960 / cam.zoom - cam.cy).toFixed(3)}px) rotateY(${cam.rotY.toFixed(3)}deg) rotateX(${cam.rotX.toFixed(3)}deg) rotateZ(${cam.rotZ.toFixed(3)}deg)`,
            transformOrigin: `${cam.cx.toFixed(2)}px ${cam.cy.toFixed(2)}px`, transformStyle: 'preserve-3d',
          }}>
            <div style={{
              position: 'absolute', left: -T, top: -T, width: BOARD_W + 2 * T, height: BOARD_H + 2 * T, background: tableBg,
              WebkitMaskImage: `radial-gradient(ellipse 2400px 3400px at ${T + 540}px ${T + BOARD_H / 2}px, #000 40%, transparent 100%)`,
              maskImage: `radial-gradient(ellipse 2400px 3400px at ${T + 540}px ${T + BOARD_H / 2}px, #000 40%, transparent 100%)`,
            }} />
            {/* Board: GSW near-black with a gold double hairline frame, like the posters. */}
            <div style={{
              position: 'absolute', left: 0, top: 0, width: BOARD_W, height: BOARD_H, overflow: 'hidden', borderRadius: 14, background: C.bg,
              boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 60px 160px rgba(0,0,0,0.7), 0 12px 40px rgba(0,0,0,0.5)',
            }}>
              <div style={{ position: 'absolute', inset: 18, border: `2px solid ${alpha(C.gold, 0.8)}` }} />
              <div style={{ position: 'absolute', inset: 30, border: `1px solid ${alpha(C.gold, 0.35)}` }} />
              <div style={{ position: 'absolute', left: 0, right: 0, top: 52, textAlign: 'center', fontFamily: FONT.cinzel, fontSize: 26, letterSpacing: 10, color: C.gold2 }}>GLOBAL SNOW WING</div>
              {grid.map((c) => (
                <div key={`slot-${c.file}`} style={{ position: 'absolute', left: c.x, top: c.y, width: CW, height: CH, border: `1px dashed ${alpha(C.gold, 0.25)}`, borderRadius: 6 }} />
              ))}
              {lightUp < 1 && (
                <div style={{
                  position: 'absolute', inset: 0, background: 'rgba(10,10,12,0.88)',
                  WebkitMaskImage: lightUp > 0 ? `radial-gradient(circle at ${PILE_CX}px ${PILE_CY}px, transparent ${holeR.toFixed(0)}px, #000 ${(holeR + feather).toFixed(0)}px)` : undefined,
                  maskImage: lightUp > 0 ? `radial-gradient(circle at ${PILE_CX}px ${PILE_CY}px, transparent ${holeR.toFixed(0)}px, #000 ${(holeR + feather).toFixed(0)}px)` : undefined,
                }} />
              )}
            </div>

            {grid.map((c, i) => {
              const { cue } = c;
              const diveT = interpolate(frame, [cue, cue + 8], [0, 1], { ...clampOpt, easing: DIVE_EASE });
              const settleT = interpolate(frame, [cue + 8, cue + 12], [0, 1], { ...clampOpt, easing: SETTLE_EASE });
              const dx = (c.px - c.x) * (1 - diveT);
              const dy = (c.py - c.y) * (1 - diveT);
              const rotFlight = c.protZ * (1 - diveT);
              const arc = Math.sin(diveT * Math.PI) * 110;
              const zDive = interpolate(diveT, [0, 1], [c.pz, HOVER_H]) + arc;
              const z = frame < cue ? c.pz : zDive * (1 - settleT);
              const press = interpolate(frame, [cue + 10, cue + 11, cue + 12], [1, 0.996, 1], clampOpt);
              const scale = (1 + Math.sin(diveT * Math.PI) * 0.06) * press;
              const isLanded = frame >= cue + 12;
              const inPile = frame < cue;
              const antDy = inPile ? ANT.pileDown * antT * (frame < ANT.to + 2 ? 1 : 0) : 0;
              const antPull = i === 0 && inPile ? ANT.topPull * antT : 0;
              const transform = isLanded
                ? 'translate3d(0px, 0px, 0px)'
                : inPile
                  ? `translate3d(${c.px - c.x + antPull}px, ${c.py - c.y + antDy}px, ${c.pz}px) rotateZ(${c.protZ}deg)`
                  : `translate3d(${dx}px, ${dy}px, ${z}px) rotateZ(${rotFlight}deg) scale(${scale})`;
              const shadowLag = interpolate(frame, [cue + 8, cue + 15], [0, 1], { ...clampOpt, easing: EASE.out });
              const shadow = isLanded
                ? `0 ${(2 + 14 * (1 - shadowLag)).toFixed(1)}px ${(6 + 30 * (1 - shadowLag)).toFixed(1)}px rgba(0,0,0,${(0.3 + 0.2 * (1 - shadowLag)).toFixed(3)})`
                : inPile
                  ? i === N - 1 ? '0 1px 3px rgba(0,0,0,.4), 0 26px 60px rgba(0,0,0,0.75)' : '0 1px 2px rgba(0,0,0,.35)'
                  : `0 ${36 - 24 * settleT}px ${70 - 50 * settleT}px rgba(0,0,0,${(0.5 - 0.25 * settleT).toFixed(3)})`;
              const showGhost = diveT > 0.02 && diveT < 0.98;
              const dist = Math.hypot(c.x + CW / 2 - PILE_CX, c.y + CH / 2 - PILE_CY);
              const dark = Math.min(1, Math.max(0, (dist - holeR) / feather)) * 0.88 * (lightUp < 1 ? 1 : 0);
              const shade = inPile ? 0.08 * (1 - lightUp) : diveT > 0.6 ? dark * Math.min(1, (diveT - 0.6) / 0.4) : 0;
              return (
                <div key={c.file} style={{ transformStyle: 'preserve-3d' }}>
                  {showGhost ? (
                    <div style={{
                      position: 'absolute', left: c.x, top: c.y, width: CW, height: CH,
                      transform: `translate3d(${dx + (c.px - c.x) * 0.06}px, ${dy + (c.py - c.y) * 0.06}px, ${z}px) rotateZ(${rotFlight}deg) scale(${scale})`,
                      opacity: 0.28 * (1 - diveT), filter: 'blur(7px)', borderRadius: 6, overflow: 'hidden',
                    }}>
                      <Img src={staticFile(`tex/${c.file}.jpg`)} style={{ width: '100%', height: '100%' }} />
                    </div>
                  ) : null}
                  <div style={{ position: 'absolute', left: c.x, top: c.y, width: CW, height: CH, transform, boxShadow: shadow, borderRadius: 6, overflow: 'hidden' }}>
                    <Img src={staticFile(`tex/${c.file}.jpg`)} style={{ width: '100%', height: '100%', display: 'block' }} />
                    {shade > 0.005 && <div style={{ position: 'absolute', inset: 0, background: `rgba(10,10,12,${shade.toFixed(3)})` }} />}
                  </div>
                </div>
              );
            })}

            {fog > 0 && (
              <div style={{
                position: 'absolute', left: -2, top: -2, width: BOARD_W + 4, height: BOARD_H + 4, borderRadius: 14, transform: 'translateZ(1px)',
                background: `linear-gradient(180deg, rgba(10,10,12,${(0.62 * fog).toFixed(3)}) 0%, rgba(10,10,12,${(0.3 * fog).toFixed(3)}) 35%, rgba(10,10,12,0) 70%)`,
              }} />
            )}
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 70% at 50% 40%, transparent 45%, rgba(5,5,6,0.6) 100%)' }} />
      {/* Bottom scrim so the headline reads over the board. */}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 58%, rgba(8,9,11,${(0.92 * labelIn).toFixed(3)}) 80%)` }} />

      <div style={{ position: 'absolute', left: 0, right: 0, top: 1478, textAlign: 'center', opacity: labelIn, fontFamily: FONT.cinzel, fontSize: 30, letterSpacing: 10, color: C.gold2 }}>
        WE BUILD YOUR VISION
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1540, direction: 'rtl', textAlign: 'center', fontFamily: FONT.kufi, fontWeight: 700, color: C.ink, lineHeight: 1.3 }}>
        <div style={{ fontSize: 96, opacity: titleIn1, transform: `translateY(${((1 - titleIn1) * 40).toFixed(1)}px)`, filter: titleIn1 < 1 ? `blur(${((1 - titleIn1) * 6).toFixed(1)}px)` : undefined }}>خمس خدمات</div>
        <div style={{ fontSize: 96, color: C.gold, opacity: titleIn2, transform: `translateY(${((1 - titleIn2) * 40).toFixed(1)}px)`, filter: titleIn2 < 1 ? `blur(${((1 - titleIn2) * 6).toFixed(1)}px)` : undefined }}>تحت مظلة واحدة</div>
      </div>
      <Grain opacity={0.07} />
    </AbsoluteFill>
  );
};
