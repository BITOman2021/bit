// Shot 1 — spotlight-hero-card (video-shotcraft card, adapted to 1080x1920 + GSW).
// A dark wall holds nine real GSW posters. A tungsten spotlight hunts across three of them,
// locks on the GSW logo poster, the camera pushes in to a left-side oblique close-up, the
// poster rises, a champagne-gold beam laps its outline twice, and a 3D note "نبني رؤيتك"
// (in the same camera space) settles back onto the wall with it. Timing kept from the demo:
// lock f34, push f40–58, rise f56–66, beam laps f68–82 / f88–108, reseat f124–142, hold to 172.
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { C, EASE, FONT, Grain, Dust, VCam, alpha, camKeys, clampOpt, ramp , type CamKey } from './common';

export const SPOT_DUR = 172;

const PAGE_W = 1080;
const PAGE_H = 1440;
const CW = 300;
const CH = 375;
const XS = [54, 390, 726];
const YS = [120, 531, 942];
export type SpotProps = { hero: string; wall: string[]; note: [string, string] };
export const DEFAULT_SPOT: SpotProps = {
  hero: 'gsw-1',
  wall: ['chk-1', 's6-2', 's6-3', 'gsw-2', 'gsw-3', 'gsw-4', 'gsw-5', 'gsw-6'],
  note: ['نبني', 'رؤيتك'],
};
const CARD = { x: XS[1], y: YS[1], w: CW, h: CH };
const MCX = CARD.x + CW / 2; // 540
const MCY = CARD.y + CH / 2; // 718.5
const RADIUS = 6;

const LOCK = 34;
const PUSH0 = 40;
const PUSH1 = 58;
const RISE0 = 56;
const RISE1 = 66;
const RESEAT0 = 124;
const LAND = 142;

const PUSH_EASE = Easing.bezier(0.35, 0, 0.2, 1);
const POP_EASE = Easing.bezier(0.2, 1.25, 0.3, 1);
const RESEAT_EASE = Easing.bezier(0.4, 0, 0.3, 1.05);

const CAM_END = { cx: MCX - 20, cy: MCY - 150, zoom: 2.3, rotX: 7, rotY: 28, rotZ: 1.5, persp: 1200 };
const KEYS: CamKey[] = [
  { frame: 0, cx: 540, cy: 720, zoom: 0.96, rotX: 0, rotY: 0, rotZ: 0, persp: 1200 },
  { frame: PUSH0, cx: 540, cy: 720, zoom: 0.96, rotX: 0, rotY: 0, rotZ: 0, persp: 1200 },
  { frame: PUSH1, ...CAM_END },
  { frame: SPOT_DUR, ...CAM_END },
];

// Screen position of a page point at the wide (pre-push) framing.
const wide = (x: number, y: number) => ({ x: 540 + (x - 540) * 0.96, y: 960 + (y - 720) * 0.96 });

const Wall: React.FC<{ wall: string[] }> = ({ wall }) => (
  <>
    <div style={{
      position: 'absolute', left: -600, top: -600, width: PAGE_W + 1200, height: PAGE_H + 1200,
      background: `radial-gradient(ellipse at 50% 45%, #1b2026 0%, #121519 55%, #0b0d10 100%)`,
    }} />
    {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => {
      if (r === 1 && c === 1) return null;
      const f = wall[r * 3 + c - (r * 3 + c > 4 ? 1 : 0)];
      return (
      <div key={`${f}-${r}-${c}`} style={{ position: 'absolute', left: XS[c], top: YS[r], width: CW, height: CH, borderRadius: RADIUS, overflow: 'hidden', boxShadow: '0 18px 40px rgba(0,0,0,0.55)' }}>
        <Img src={staticFile(`tex/${f}.jpg`)} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
      );
    }))}
  </>
);

export const SceneSpotlight: React.FC<Partial<SpotProps>> = (props) => {
  const { hero, wall, note } = { ...DEFAULT_SPOT, ...props };
  const frame = useCurrentFrame();
  const cam = camKeys(KEYS, frame, PUSH_EASE);

  const lamp = interpolate(frame, [1, 3, 4, 6], [0, 1, 0.62, 1], clampOpt);

  // Spotlight hunts three posters, then locks on the logo poster (screen px).
  const a = wide(XS[0] + CW / 2, YS[0] + CH / 2);
  const b = wide(XS[2] + CW / 2, YS[1] + CH / 2);
  const c = wide(XS[1] + CW / 2, YS[2] + CH / 2);
  const m = wide(MCX, MCY);
  const ST = [4, 10, 13, 19, 22, 28, LOCK, PUSH1];
  const spotX = interpolate(frame, ST, [a.x, a.x, b.x, b.x, c.x, c.x, m.x, 540 + 20 * 2.3], { ...clampOpt, easing: EASE.smooth });
  const spotY = interpolate(frame, ST, [a.y, a.y, b.y, b.y, c.y, c.y, m.y, 960 + 150 * 2.3], { ...clampOpt, easing: EASE.smooth });
  const poolBase = interpolate(frame, [22, LOCK, PUSH1], [270, 230, 520], { ...clampOpt, easing: EASE.swift });
  const pulse = interpolate(frame, [LOCK, LOCK + 4, LOCK + 10], [0, 0.06, 0], clampOpt);
  const breathe = 1 + 0.015 * Math.sin((frame - LAND) / 14) * ramp(frame, LAND, 20, EASE.out);
  const poolRx = poolBase * (1 + pulse) * breathe;
  const poolRy = poolBase * 1.15 * (1 + pulse) * breathe;
  const dark = interpolate(frame, [0, LOCK, PUSH1], [0.9, 0.92, 0.94], clampOpt);
  const cardLight = ramp(frame, LOCK + 4, PUSH1 - LOCK - 4, EASE.smooth);
  const holdBreath = 1 + 0.012 * Math.sin((frame - LAND) / 14) * ramp(frame, LAND, 20, EASE.out);

  const rise = interpolate(frame, [RISE0, RISE1], [0, 1], { ...clampOpt, easing: POP_EASE });
  const reseat = interpolate(frame, [RESEAT0, LAND], [0, 1], { ...clampOpt, easing: RESEAT_EASE });
  const lift = rise * (1 - reseat);
  const bob = Math.sin(((frame - RISE1) / 40) * Math.PI * 2) * 4 * lift;
  const z = 70 * lift + bob;
  const landed = frame >= LAND;
  const press = interpolate(frame, [LAND - 4, LAND - 1, LAND], [1, 0.997, 1], clampOpt);
  const shadow = `${-8 * lift}px ${8 * lift}px ${10 + 10 * lift}px rgba(10,8,6,${0.35 * lift}), ${-26 * lift}px ${36 * lift}px ${70 * lift}px rgba(10,8,6,${0.45 * lift})`;
  const slotVis = Math.min(1, rise * 2) * (1 - reseat);
  const landPulse = interpolate(frame, [LAND - 4, LAND, LAND + 14], [0, 1, 0], clampOpt);
  const slotEdge = Math.min(1, 0.45 * (1 - reseat)) + landPulse * 0.5;

  const beam1Prog = interpolate(frame, [68, 82], [0, 1], { ...clampOpt, easing: EASE.linear });
  const beam1On = frame >= 67 && frame <= 83;
  const beam2Prog = interpolate(frame, [88, 108], [0, 1], { ...clampOpt, easing: EASE.swift });
  const beam2On = frame >= 87 && frame <= 109;
  const beamTrail = interpolate(frame, [108, 122], [0.4, 0], clampOpt);
  const bw = CW + 6;
  const bh = CH + 6;
  const rimOn = 0.5 * Math.min(1, lift + ramp(frame, PUSH0, 16, EASE.linear));

  const noteIn = ramp(frame, 70, 14, EASE.out);
  const noteSettle = interpolate(frame, [RESEAT0 - 4, LAND], [0, 1], { ...clampOpt, easing: RESEAT_EASE });
  const noteZ = 4 + (60 + Math.sin(((frame - 70) / 44) * Math.PI * 2) * 3) * (1 - noteSettle);
  const hl = ramp(frame, 84, 12, EASE.swift);

  // Volumetric cone from a lamp above-right.
  const sx = spotX + 260;
  const sy = -700;
  const coneW = poolRx * 0.6;
  const cone = `${sx - 20}px ${sy}px, ${sx + 20}px ${sy}px, ${spotX + coneW}px ${spotY}px, ${spotX - coneW}px ${spotY}px`;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <VCam cam={cam} pageW={PAGE_W} pageH={PAGE_H} bg={C.bg}>
        <Wall wall={wall} />
        <div style={{ position: 'absolute', left: -600, right: -600, bottom: 0, height: 6, background: 'rgba(255,240,220,0.7)', filter: 'blur(6px)', opacity: rimOn }} />

        {/* Page-space dark field with a poster-shaped soft hole (light hugs the hero poster edge-to-edge). */}
        {cardLight > 0.001 ? (
          <svg width={PAGE_W + 1200} height={PAGE_H + 1200} style={{ position: 'absolute', left: -600, top: -600, transform: 'translateZ(1px)', opacity: cardLight, pointerEvents: 'none' }}>
            <defs>
              <filter id="tight" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18" /></filter>
              <filter id="wideb" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="50" /></filter>
              <mask id="hole" maskUnits="userSpaceOnUse" x={0} y={0} width={PAGE_W + 1200} height={PAGE_H + 1200}>
                <rect x={0} y={0} width={PAGE_W + 1200} height={PAGE_H + 1200} fill="white" />
                <rect x={600 + CARD.x - 50} y={600 + CARD.y - 40} width={CW + 100} height={CH + 80} rx={60} fill="#262626" filter="url(#wideb)" />
                <rect x={600 + CARD.x - 12} y={600 + CARD.y - 12} width={CW + 24} height={CH + 24} rx={RADIUS + 12} fill="black" filter="url(#tight)" />
              </mask>
            </defs>
            <rect x={0} y={0} width={PAGE_W + 1200} height={PAGE_H + 1200} fill="rgb(14,12,10)" fillOpacity={Math.min(0.97, 0.94 * holdBreath)} mask="url(#hole)" />
          </svg>
        ) : null}

        <div style={{ transformStyle: 'preserve-3d' }}>
          {slotVis > 0.02 || landPulse > 0.02 ? (
            <div style={{
              position: 'absolute', left: CARD.x - 2, top: CARD.y - 2, width: CW + 4, height: CH + 4, transform: 'translateZ(1.5px)',
              background: slotVis > 0.02 ? '#101317' : 'transparent', borderRadius: RADIUS, opacity: Math.max(slotVis, landPulse),
            }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, border: `1.5px solid ${C.gold}`, opacity: slotEdge, boxShadow: landPulse > 0.02 ? `0 0 ${(22 * landPulse).toFixed(1)}px ${alpha(C.gold2, 0.8)}` : undefined }} />
            </div>
          ) : null}

          <div style={{
            position: 'absolute', left: CARD.x, top: CARD.y, width: CW, height: CH,
            transform: `translateZ(${(z + 2).toFixed(2)}px) scale(${press})`, transformOrigin: 'center center', transformStyle: 'preserve-3d',
          }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, overflow: 'hidden', boxShadow: landed ? 'none' : shadow }}>
              <Img src={staticFile(`tex/${hero}.jpg`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(200deg, rgba(255,238,212,0.22), rgba(255,238,212,0) 45%, rgba(20,16,10,0.08) 100%)', opacity: lift }} />
            </div>
            <div style={{
              position: 'absolute', inset: 0, borderRadius: RADIUS, pointerEvents: 'none',
              boxShadow: `inset 0 0 0 1px rgba(255,255,255,${(0.5 * lift).toFixed(3)}), 0 0 0 1.5px rgba(255,236,205,${(0.6 * cardLight).toFixed(3)}), 0 0 40px rgba(255,214,160,${(0.18 * cardLight).toFixed(3)})`,
            }} />
            {(beam1On || beam2On) && lift > 0.4 ? (
              <svg width={bw} height={bh} viewBox={`0 0 ${bw} ${bh}`} style={{
                position: 'absolute', left: -3, top: -3, overflow: 'visible', pointerEvents: 'none', opacity: beam1On ? 1 : 0.62,
                filter: `drop-shadow(0 0 5px ${alpha(C.gold2, 0.9)}) drop-shadow(0 0 14px rgba(255,236,200,0.55))`,
              }}>
                <rect x={2} y={2} width={bw - 4} height={bh - 4} rx={RADIUS} fill="none" stroke={C.gold2} strokeWidth={beam1On ? 4 : 3} strokeLinecap="round"
                  pathLength={1} strokeDasharray="0.16 1" strokeDashoffset={-(beam1On ? beam1Prog : beam2Prog)} />
                <rect x={2} y={2} width={bw - 4} height={bh - 4} rx={RADIUS} fill="none" stroke="rgba(255,250,238,0.98)" strokeWidth={beam1On ? 2 : 1.5} strokeLinecap="round"
                  pathLength={1} strokeDasharray="0.16 1" strokeDashoffset={-(beam1On ? beam1Prog : beam2Prog)} />
              </svg>
            ) : null}
            {beamTrail > 0.01 ? <div style={{ position: 'absolute', inset: -3, borderRadius: RADIUS + 3, border: `1.5px solid ${C.gold2}`, opacity: beamTrail }} /> : null}
          </div>
        </div>
      </VCam>

      {/* Screen-space lighting: lights-off multiply, warm pool, volumetric cone with dust. */}
      <AbsoluteFill style={{
        background: `radial-gradient(${(poolRx * 1.35).toFixed(1)}px ${(poolRy * 1.35).toFixed(1)}px at ${spotX.toFixed(1)}px ${spotY.toFixed(1)}px, rgba(14,12,10,0) 0%, rgba(14,12,10,0) 26%, rgba(14,12,10,${(dark * 0.25).toFixed(3)}) 44%, rgba(14,12,10,${(dark * 0.62).toFixed(3)}) 62%, rgba(14,12,10,${(dark * 0.9).toFixed(3)}) 80%, rgba(14,12,10,${dark.toFixed(3)}) 100%)`,
        mixBlendMode: 'multiply', opacity: lamp * (1 - cardLight),
      }} />
      <AbsoluteFill style={{ background: 'rgba(14,12,10,1)', mixBlendMode: 'multiply', opacity: 0.86 * (1 - lamp) }} />
      <AbsoluteFill style={{
        background: `radial-gradient(${(poolRx * 1.2).toFixed(1)}px ${(poolRy * 1.2).toFixed(1)}px at ${spotX.toFixed(1)}px ${spotY.toFixed(1)}px, rgba(255,238,212,0.22) 0%, rgba(255,238,212,0.1) 50%, rgba(255,238,212,0) 80%)`,
        mixBlendMode: 'soft-light', opacity: lamp * (1 - cardLight),
      }} />
      <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: lamp * (1 - 0.45 * ramp(frame, PUSH0, 18, EASE.smooth)) }}>
        <div style={{ position: 'absolute', inset: 0, filter: 'blur(26px)' }}>
          <div style={{
            position: 'absolute', inset: 0, clipPath: `polygon(${cone})`,
            background: `linear-gradient(${(Math.atan2(spotY - sy, spotX - sx) * 180 / Math.PI - 90).toFixed(1)}deg, rgba(255,238,212,0.32) 0%, rgba(255,238,212,0.15) 60%, rgba(255,238,212,0.05) 100%)`,
          }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, clipPath: `polygon(${cone})` }}>
          <Dust frame={frame} count={40} seed={4} />
        </div>
      </AbsoluteFill>

      {/* 3D note in the same camera, drawn above the lights (self-lit), with a dark backing. */}
      <VCam cam={cam} pageW={PAGE_W} pageH={PAGE_H}>
        {frame >= 70 ? (
          <div style={{ transformStyle: 'preserve-3d' }}>
            <div style={{
              position: 'absolute', left: MCX - 230, top: CARD.y - 150, width: 460, height: 130,
              transform: `translateZ(${(noteZ - 1).toFixed(2)}px) translateY(${((1 - noteIn) * 20).toFixed(2)}px)`,
              background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(13,16,19,0.97) 0%, rgba(13,16,19,0.9) 60%, rgba(13,16,19,0) 100%)',
              filter: 'blur(6px)', opacity: noteIn,
            }} />
            <div style={{
              position: 'absolute', left: MCX - 200, top: CARD.y - 128, width: 400, direction: 'rtl', textAlign: 'center',
              transform: `translateZ(${noteZ.toFixed(2)}px) translateY(${((1 - noteIn) * 20).toFixed(2)}px)`,
              opacity: noteIn, filter: noteIn < 1 ? `blur(${((1 - noteIn) * 4).toFixed(2)}px)` : undefined,
              fontFamily: FONT.kufi, fontWeight: 700, fontSize: 46, lineHeight: 1.5, color: C.ink, whiteSpace: 'nowrap',
            }}>
              <span style={{ textShadow: '0 2px 14px rgba(0,0,0,0.6)' }}>{note[0]} </span>
              <span style={{ position: 'relative', display: 'inline-block', padding: '0 8px' }}>
                <span style={{ position: 'absolute', right: 0, top: '18%', bottom: '8%', width: `${(hl * 100).toFixed(2)}%`, background: C.gold, borderRadius: 4 }} />
                <span style={{ position: 'relative', color: hl > 0.55 ? C.bg : C.ink }}>{note[1]}</span>
              </span>
            </div>
          </div>
        ) : null}
      </VCam>
      <Grain opacity={0.07} />
    </AbsoluteFill>
  );
};
