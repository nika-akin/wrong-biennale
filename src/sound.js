/* Sound only when something happens. Each thing has its own sound, cut from the music. Near is loud, far is faint.
   The walls around the listener decide the echo, and a wall between listener and sound muffles it. */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), METRES = 5;                          /* one unit of a space sounds like five metres */
/* 42 directions, evenly spread */
const RAYS = Array.from({ length: 42 }, (_, i) => { const y = 1 - (i + .5) / 21, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r] });

/* what surrounds a point: how closed it is (0 open, 1 closed) and how far the walls are */
export function surroundings(walls, x, y, z, reach = 11) {
  const near = new Float32Array(RAYS.length).fill(reach);
  for (let i = 0; i < walls.length; i += 3) { const a = walls[i] - x, b = walls[i + 1] - y, c = walls[i + 2] - z, d = Math.hypot(a, b, c); if (d > reach || d < .05) continue; let k = 0, m = -2; for (let j = 0; j < RAYS.length; j++) { const q = a * RAYS[j][0] + b * RAYS[j][1] + c * RAYS[j][2]; if (q > m) { m = q; k = j } } if (d < near[k]) near[k] = d }
  let shut = 0, sum = 0; for (const d of near) if (d < reach) { shut++; sum += d } return { closed: shut / RAYS.length, distance: shut ? sum / shut : reach }
}
/* how much stone lies between two points: 0 free, 1 behind a wall */
export function between(walls, a, b, thick = .42) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, n = Math.max(2, Math.ceil(l / .5)); let hit = 0; const seen = new Uint8Array(n);
  for (let i = 0; i < walls.length; i += 3) { const p = [walls[i] - a[0], walls[i + 1] - a[1], walls[i + 2] - a[2]], t = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (l * l); if (t * l < .7 || (1 - t) * l < 1.1) continue; const e = Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t); if (e < thick) { const s = Math.min(n - 1, Math.floor(t * n)); if (!seen[s]) { seen[s] = 1; hit++ } } }
  return clamp(hit / 3, 0, 1)
}

export function createSound(context, clips) {
  const c = context, out = c.createGain(), dry = c.createGain(), wet = c.createGain(), echo = c.createDelay(1), back = c.createGain(), dull = c.createBiquadFilter(), echoOut = c.createGain(), limit = c.createDynamicsCompressor();
  const room = (seconds, dark) => { const n = Math.floor(seconds * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const t = i / n; low += (rnd() - low) * (dark + (1 - dark) * (1 - t)) * .6; d[i] = low * Math.pow(1 - t, 2.6) } } return b };
  const small = c.createConvolver(), large = c.createConvolver(), toSmall = c.createGain(), toLarge = c.createGain(); small.buffer = room(1.1, .25); large.buffer = room(4.2, .08);
  dull.type = 'lowpass'; dull.frequency.value = 1500; back.gain.value = 0; echoOut.gain.value = 0; wet.gain.value = 0; toSmall.gain.value = 1; toLarge.gain.value = 0;
  dry.connect(out); wet.connect(toSmall); wet.connect(toLarge); toSmall.connect(small); toLarge.connect(large); small.connect(out); large.connect(out);
  dry.connect(echo); echo.connect(dull); dull.connect(back); back.connect(echo); dull.connect(echoOut); echoOut.connect(out); echoOut.connect(wet); out.connect(limit); limit.connect(c.destination); out.gain.value = .9;
  const buffers = []; const ready = Promise.all(clips.map(async (s, i) => { const b = atob(s), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); buffers[i] = await c.decodeAudioData(a.buffer) }));
  const glide = (p, v, t = .5) => { if (p.setTargetAtTime) p.setTargetAtTime(v, c.currentTime, t); else p.value = v }; const last = {}; let room_ = { closed: 0, distance: 11 };
  return {
    out, ready, get room() { return room_ },
    /* called a few times a second */
    around(r, t = .5) { room_ = r; const w = clamp((r.closed - .12) / .6, 0, 1), big = clamp((r.distance - 1.5) / 5, 0, 1); glide(wet.gain, .08 + 1.9 * w, t); glide(toLarge.gain, big, t); glide(toSmall.gain, 1 - big, t); glide(echo.delayTime, clamp(2 * r.distance * METRES / 343, .03, .6), t); glide(back.gain, .5 * w * (.4 + .6 * big), t); glide(echoOut.gain, .42 * w, t) },
    /* key: which sound; from: where it is relative to the listener's ears; force 0..1; wall 0..1 */
    play(key, from, force = .6, wall = 0, pitch = 1) {
      const b = buffers[key % buffers.length], now = c.currentTime; if (!b || now - (last[key] ?? -9) < 1.2) return; last[key] = now;
      const d = Math.hypot(...from), s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : null, level = clamp(force, .1, 1) * 1.6 / (1 + Math.pow(d / 2.4, 1.7)) * (1 - .62 * wall);
      s.buffer = b; s.playbackRate.value = pitch; f.type = 'lowpass'; f.frequency.value = Math.max(260, 14000 / (1 + d * .35) * Math.pow(.05, wall)); g.gain.value = level;
      s.connect(f); f.connect(g); if (p) { p.pan.value = clamp(from[0] / (d + .6), -.85, .85); g.connect(p); p.connect(dry); p.connect(wet) } else { g.connect(dry); g.connect(wet) } s.start(); return level
    } }
}
