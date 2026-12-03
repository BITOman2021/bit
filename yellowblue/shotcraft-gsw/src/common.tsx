// Shared GSW design tokens + helpers for the Video Shotcraft test reel (1080x1920 @30fps).
// Camera math is adapted from video-shotcraft's PageCam2D (Apache-2.0), re-centred for a vertical viewport.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, staticFile } from 'remotion';

export const W = 1080;
export const H = 1920;
export const VX = W / 2;
export const VY = H / 2;

// GSW tokens, taken from the published GSW posters (set2/out).
export const C = {
  bg: '#0d1013', // near-black poster background
  bg2: '#15191e',
  gold: '#be9a4f', // primary gold
  gold2: '#d1b177', // light gold (Latin caps)
  navy: '#1a2e45',
  cream: '#f5f1e8',
  ink: '#f6f3ec',
};

export const FONT = {
  kufi: 'GSWKufi', // Reem Kufi 700: Arabic display
  plex: 'GSWPlex', // IBM Plex Arabic 600: Arabic body
  cinzel: 'GSWCinzel', // Cinzel 600: Latin caps
};

export const FontFaces: React.FC = () => (
  <style>{`
    @font-face { font-family: ${FONT.kufi}; src: url(${staticFile('fonts/ReemKufi-700.ttf')}) format('truetype'); font-weight: 700; }
    @font-face { font-family: ${FONT.plex}; src: url(${staticFile('fonts/PlexArabic-600.ttf')}) format('truetype'); font-weight: 600; }
    @font-face { font-family: ${FONT.cinzel}; src: url(${staticFile('fonts/Cinzel-600.ttf')}) format('truetype'); font-weight: 600; }
  `}</style>
);

export const clampOpt = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const EASE = {
  smooth: Easing.bezier(0.45, 0, 0.55, 1),
  swift: Easing.bezier(0.3, 0, 0.1, 1),
  out: Easing.bezier(0.16, 1, 0.3, 1),
  linear: (t: number) => t,
};

export const ramp = (frame: number, start: number, dur: number, ease: (t: number) => number = EASE.out) =>
  interpolate(frame, [start, start + dur], [0, 1], { ...clampOpt, easing: ease });

export const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// Deterministic PRNG (mulberry32): no Math.random, renders are reproducible.
export const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export type Cam = { cx: number; cy: number; zoom: number; rotX: number; rotY: number; rotZ: number; persp: number };

// Vertical page camera: (cx, cy) in page space is aimed at the viewport centre (540, 960).
export const VCam: React.FC<{ cam: Cam; pageW: number; pageH: number; children: React.ReactNode; bg?: string }> = ({
  cam, pageW, pageH, children, bg,
}) => (
  <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: bg }}>
    <div style={{ position: 'absolute', inset: 0, perspective: `${(cam.persp * cam.zoom).toFixed(2)}px`, perspectiveOrigin: `${VX}px ${VY}px` }}>
      <div
        style={{
          position: 'absolute', width: pageW, height: pageH, zoom: cam.zoom,
          transform: `translate(${(VX / cam.zoom - cam.cx).toFixed(3)}px, ${(VY / cam.zoom - cam.cy).toFixed(3)}px) rotateY(${cam.rotY.toFixed(3)}deg) rotateX(${cam.rotX.toFixed(3)}deg) rotateZ(${cam.rotZ.toFixed(3)}deg)`,
          transformOrigin: `${cam.cx.toFixed(2)}px ${cam.cy.toFixed(2)}px`,
          transformStyle: 'preserve-3d',
        }}
      >
        {children}
      </div>
    </div>
  </AbsoluteFill>
);

// Linear-keyframe camera with one easing per segment (spotlight shot).
export type CamKey = Cam & { frame: number };
export const camKeys = (keys: CamKey[], frame: number, ease: (t: number) => number): Cam => {
  let a = keys[0];
  let b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (frame >= keys[i].frame && frame <= keys[i + 1].frame) { a = keys[i]; b = keys[i + 1]; break; }
  }
  const t = a.frame === b.frame ? 1 : interpolate(frame, [a.frame, b.frame], [0, 1], { ...clampOpt, easing: ease });
  const m = (x: number, y: number) => x + (y - x) * t;
  return { cx: m(a.cx, b.cx), cy: m(a.cy, b.cy), zoom: m(a.zoom, b.zoom), rotX: m(a.rotX, b.rotX), rotY: m(a.rotY, b.rotY), rotZ: m(a.rotZ, b.rotZ), persp: m(a.persp, b.persp) };
};

// Monotone cubic Hermite spline per parameter (deck shot: velocity-continuous camera).
export const hermite = (xs: number[], ys: number[]) => {
  const n = xs.length;
  const d = xs.slice(0, -1).map((x, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - x));
  const m = xs.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
};

// Film grain: static deterministic SVG noise, soft-light.
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.06 }) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'soft-light', opacity, background: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}") 0 0 / 256px 256px repeat` }} />
  );
};

// Floating dust specks inside a light beam (deterministic).
export const Dust: React.FC<{ frame: number; count?: number; seed?: number; color?: string; opacity?: number }> = ({
  frame, count = 36, seed = 4, color = '#fff1dc', opacity = 0.6,
}) => {
  const r = mulberry32(seed);
  const specks = Array.from({ length: count }, () => ({ x: r() * W, y: r() * H, s: 1 + r() * 2.4, v: 0.15 + r() * 0.35, ph: r() * Math.PI * 2, a: 0.3 + r() * 0.7 }));
  return (
    <AbsoluteFill style={{ opacity }}>
      {specks.map((p, i) => (
        <div key={i} style={{
          position: 'absolute', left: p.x + Math.sin(frame / 40 + p.ph) * 14, top: (p.y - frame * p.v + H) % H,
          width: p.s, height: p.s, borderRadius: '50%', background: color, opacity: p.a, filter: 'blur(0.6px)',
        }} />
      ))}
    </AbsoluteFill>
  );
};
