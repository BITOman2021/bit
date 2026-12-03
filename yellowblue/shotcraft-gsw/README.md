# GSW × Video Shotcraft — test reel (1080×1920, 30fps, 15.7s)

Built with shot cards from [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (Apache-2.0), adapted to vertical and to GSW's identity:

1. `spotlight-hero-card` (172f): spotlight hunts a wall of real GSW posters, locks on the logo poster, push-in, rise, gold beam laps, 3D note «نبني رؤيتك».
2. `deck-deal-flyin` (150f): 18 real GSW posters dealt from a pile onto the board with hard-accelerating cadence; headline «خمس خدمات / تحت مظلة واحدة».
3. `logo-shrink-wordmark-lockup` (150f): gold ring + emblem collapse with overshoot, GLOBAL SNOW WING letter stagger, Arabic name word-by-word, tagline, real contact line.

Tokens: bg #0d1013, gold #be9a4f / #d1b177, cream #f5f1e8; fonts Reem Kufi 700, IBM Plex Arabic 600, Cinzel 600.
Music: `house-vibez.mp3` (Mixkit Stock Music Free License, Lily J). No SFX (Freesound needs an API key).

```bash
npm ci
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell   # cloud session only
npx remotion render src/index.ts GswReel out/reel.mp4 --props='{"bgm":true}' --browser-executable=$B
npx remotion studio src/index.ts   # live preview on your PC
```
Outputs: `../gsw-shotcraft-reel.mp4` (music, -16 LUFS) and `../gsw-shotcraft-reel-nomusic.mp4`.
