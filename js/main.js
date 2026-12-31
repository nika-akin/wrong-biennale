/* Two rooms: the film at the entrance, and the open space behind it. This file runs the clock and listens to the visitor. */
{
  const $ = id => document.getElementById(id), canvas = $('scene'), open = $('space'), wait = $('wait'), music = $('music'), line = $('line');
  const calmer = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
  let draw = null, space = null, inside = false, filmOn = true, clock = 0, walk = 0, last = 0, playing = !calmer, quality = 1, slow = 0, fade = 0, dive = 0, dip = 0, level = 0, analyser = null, bins = null;
  const turn = [0, 0], want = [0, 0], keys = {}; let grab = null;

  const say = text => { wait.textContent = text; wait.hidden = !text };
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s) });
  const later = s => new Promise(ok => setTimeout(ok, s * 1000));
  const begin = () => { const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no WebGL'); draw = createScene(gl) };

  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (document.hidden) return;
    const meter = inside ? analyser2 : music.paused ? null : analyser; bins ??= new Uint8Array(64);
    if (meter && on) { meter.getByteFrequencyData(bins); level += (bins.reduce((a, b) => a + b, 0) / bins.length / 150 - level) * .12 } else level *= .95;
    /* a softer picture on slower machines */
    slow = slow * .96 + (dt > .034 ? .04 : 0); if (slow > .6 && quality > .35) { quality *= .75; slow = 0 }
    if (draw && filmOn) {
      if (playing) clock += dt; fade = Math.min(1, fade + dt / 2.5); dive += (dip - dive) * (1 - Math.exp(-dt * 1.3));
      for (const i of [0, 1]) { if (!grab) want[i] *= Math.exp(-dt * .25); turn[i] += (want[i] - turn[i]) * (1 - Math.exp(-dt * 5)) }
      const pixel = Math.min(1.5, devicePixelRatio || 1) * (quality < .6 ? .75 : 1), w = Math.round(canvas.clientWidth * pixel), h = Math.round(canvas.clientHeight * pixel);
      if (w && h) { if (canvas.width != w || canvas.height != h) { canvas.width = w; canvas.height = h } draw({ time: clock, frame: Math.floor(now / 83), width: w, height: h, pixel, sound: Math.min(1, level), turn, quality, fade, dive }) }
    }
    if (space && inside) { if (playing) walk += dt; fit(); space.step({ time: walk, dt, sound: Math.min(1, level), keys }); $('place').hidden = space.me.world != 0; space.draw() }
  };
  let size = ''; const fit = () => { const r = Math.min(touch ? 1.5 : 2, devicePixelRatio || 1) * Math.max(.6, quality), s = [innerWidth, innerHeight, r].join(); if (s != size) { size = s; space.size(innerWidth, innerHeight, r) } };

  /* ---------- the way in and out ---------- */
  const hint = async lines => { for (const t of lines) { line.classList.add('gone'); await later(.8); if (!inside) return; line.textContent = t; line.classList.remove('gone'); await later(7) } if (inside) line.classList.add('gone') };
  const first = line.textContent;
  $('enter').addEventListener('click', async () => {
    const b = $('enter'); b.disabled = true; b.textContent = 'Opening'; dip = .3;
    try {
      if (typeof OPEN == 'undefined') await load('js/space.js');
      open.hidden = false; space ??= OPEN.createSpace({ canvas: open, small: touch });
      await space.ready(); dip = 1; fit(); space.step({ time: walk = 20, dt: 0, keys }); space.draw(); await later(.9);
      inside = true; if (on) { fadeMusic(0); listenInside().catch(console.error) } open.classList.add('open'); canvas.style.pointerEvents = 'none'; open.style.zIndex = 1; document.body.classList.add('inside'); b.hidden = true;
      $('out').hidden = $('leave').hidden = false; await later(2); if (inside) filmOn = false;
      hint([touch ? 'Drag to look. Tap to go there.' : 'Drag to look. Click to go there.', 'Take the lake and put it somewhere else.', 'Touch a picture to lay it on the ground.', 'The small cloud is another space.'])
    } catch (e) { console.error(e); open.hidden = true; dip = 0; b.disabled = false; b.textContent = 'Try again' }
  });
  $('leave').addEventListener('click', () => { inside = false; filmOn = true; dip = 0; open.classList.remove('open'); canvas.style.pointerEvents = ''; document.body.classList.remove('inside'); setTimeout(() => { if (!inside) open.style.zIndex = '' }, 1800);
    space?.quiet(); if (on) { music.volume = 0; music.play().then(() => fadeMusic(.7)).catch(() => {}) }
    $('out').hidden = $('leave').hidden = $('place').hidden = true; $('enter').hidden = $('enter').disabled = false; $('enter').textContent = 'Enter'; line.textContent = first; line.classList.remove('gone') });
  $('out').addEventListener('click', () => space.out());

  /* ---------- hands at the entrance: look around, the view slowly comes back by itself ---------- */
  canvas.addEventListener('pointerdown', e => { grab = [e.clientX, e.clientY, want[0], want[1]]; canvas.setPointerCapture(e.pointerId) });
  canvas.addEventListener('pointermove', e => { if (!grab) return; want[0] = Math.max(-1.1, Math.min(1.1, grab[2] - (e.clientX - grab[0]) / canvas.clientWidth * 2.4)); want[1] = Math.max(-.7, Math.min(.7, grab[3] + (e.clientY - grab[1]) / canvas.clientHeight * 1.6)) });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null });

  /* ---------- hands in the space ---------- */
  const fingers = new Map(), at = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; let hold = null, gap = 0;
  open.addEventListener('pointerdown', e => { if (!inside) return; open.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { hold = null; space.release(); gap = 0; return }
    const figure = space.holds(...at(e)); if (figure) space.grab(...at(e), figure); hold = { figure, path: 0, since: performance.now() } });
  open.addEventListener('pointermove', e => { if (!inside) return; const f = fingers.get(e.pointerId); if (!f) { if (!touch) open.style.cursor = space.holds(...at(e)) ? 'grab' : 'crosshair'; return }
    const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY;
    if (fingers.size > 1) { const [a, b] = [...fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) space.push((g - gap) * .07); gap = g; return }
    if (!hold) return; hold.path += Math.hypot(dx, dy); if (hold.figure) space.drag(...at(e)); else if (hold.path > 6) space.look(dx / innerHeight * 1.7, dy / innerHeight * 1.7) });
  const lift = e => { if (!fingers.delete(e.pointerId) || !space) return; space.release(); if (inside && e.type == 'pointerup' && hold && hold.path <= 6 && performance.now() - hold.since < 400) space.touch(...at(e)); hold = null; gap = 0 };
  open.addEventListener('pointerup', lift); open.addEventListener('pointercancel', lift);
  open.addEventListener('wheel', e => { e.preventDefault(); if (inside) space.push(Math.max(-3, Math.min(3, -e.deltaY * (e.deltaMode ? .4 : .012)))) }, { passive: false });
  const KEYS = { KeyW: 'ahead', ArrowUp: 'ahead', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyE: 'up', KeyQ: 'down', ShiftLeft: 'down' };

  /* ---------- sound: starts with one click, also on phones ----------
     At the entrance the whole music plays. Inside there is silence until something happens. */
  let audio = null, on = false, ears = null;
  const fadeMusic = to => { const from = music.volume, t0 = performance.now(); (function go() { const k = Math.min(1, (performance.now() - t0) / 1800); music.volume = from + (to - from) * k; if (k < 1) requestAnimationFrame(go); else if (!to) music.pause() })() };
  const listenInside = async () => { if (!on || !space) return; if (!window.SOUNDS) await load('data/sounds.js'); ears = await space.sound(audio, window.SOUNDS); if (!analyser2) { analyser2 = audio.createAnalyser(); analyser2.fftSize = 128 } ears.out.connect(analyser2) }; let analyser2 = null;
  $('sound').addEventListener('click', async () => {
    if (on) { on = false; space?.quiet(); music.pause(); $('sound').textContent = 'Sound on'; return }
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)(); await audio.resume(); on = true; $('sound').textContent = 'Sound off';
      if (inside) return void await listenInside();
      if (!analyser && location.protocol.startsWith('http')) { const s = audio.createMediaElementSource(music); analyser = audio.createAnalyser(); analyser.fftSize = 128; bins = new Uint8Array(64); s.connect(analyser); analyser.connect(audio.destination) }
      music.volume = .7; await music.play()
    } catch (e) { on = false; console.error(e); $('sound').textContent = 'No sound available' }
  });
  const pause = () => { playing = !playing; $('pause').textContent = playing ? 'Pause' : 'Continue' };
  $('pause').addEventListener('click', pause); if (calmer) $('pause').textContent = 'Continue';
  const about = o => { $('about').hidden = !o; $('more').setAttribute('aria-expanded', o) };
  $('more').addEventListener('click', () => about($('about').hidden));
  addEventListener('keydown', e => { if (e.key == 'Escape') about(false); if (e.ctrlKey || e.metaKey || e.altKey) return; if (inside && KEYS[e.code]) { keys[KEYS[e.code]] = 1; e.preventDefault() } if (e.key == ' ' && e.target == document.body) { e.preventDefault(); if (inside) keys.up = 1; else pause() } });
  addEventListener('keyup', e => { if (KEYS[e.code]) keys[KEYS[e.code]] = 0; if (e.key == ' ') keys.up = 0 });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0 });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); draw = null; if (!inside) say('One moment') });
  canvas.addEventListener('webglcontextrestored', () => { begin(); say('') });

  (async () => {
    try {
      if (typeof LANDSCAPES == 'undefined') await Promise.all([load('data/landscapes.js'), load('data/astronaut.js')]);
      begin(); say(''); requestAnimationFrame(frame);
      /* quietly fetch the first space while the film runs */
      await later(3); for (const f of ['js/space.js', 'data/space/seen.js', ...['astronaut', 'study'].map(n => `data/space/${n}.js`)]) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = f; document.head.append(l) }
    } catch (e) { document.body.style.background = '#060606 url(preview.jpg) center/cover'; say('This device cannot show the moving piece. Here is a still.'); $('enter').hidden = true; console.error(e) }
  })()
}
