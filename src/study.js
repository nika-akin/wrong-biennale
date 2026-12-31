/* The object of study: one ground, five satellite pictures of it, and a lake that can be moved.
   From far the ground is what it is, a flat picture. Close by, it rises to the heights a depth model guessed for it.
   Every relief at rest is one the model really gave (see research/). Between two of them the ground only passes over. */
import * as THREE from 'three';
import { bending, matter } from './matter.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) };
const SIZE = 5, AT = [0, -2.7, -1.4];
/* the window is 0.61 distances wide, so one per cent of the distance is 0.033 of its half width; shown at 4 tenths of that, so that one can still see over them */
const RISE = .0328 * .42;

export async function createStudy({ picture, small, webgl1 }) {
  const d = window.STUDY, N = d.n, raw = new Int16Array(Uint8Array.from(atob(d.fields), c => c.charCodeAt(0)).buffer), fields = d.fields = null || Array.from({ length: raw.length / N / N }, (_, i) => Float32Array.from(raw.subarray(i * N * N, (i + 1) * N * N), v => v / d.scale));
  const load = async (u, wrap) => { const t = await picture(u, small ? 512 : 1024); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t };
  const [lake, ...pics] = await Promise.all([d.lake, ...d.pictures].map(u => load(u))), group = new THREE.Group(), dry = d.dates.indexOf(6), solids = [];
  delete window.STUDY;

  /* ---------- the ground ---------- */
  const shape = new THREE.PlaneGeometry(2, 2, N - 1, N - 1), P = shape.attributes.position.array, NO = shape.attributes.normal.array, uv = shape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const base = new THREE.MeshStandardMaterial({ map: pics[dry], side: THREE.DoubleSide, metalness: .05, roughness: .95, color: 0xc2c2c2 }), ground = new THREE.Mesh(shape); ground.position.set(...AT); ground.rotation.x = -Math.PI / 2; ground.scale.setScalar(SIZE); ground.updateMatrix(); ground.matrixAutoUpdate = false;
  for (let i = 0; i < N * N; i++) P[i * 3 + 2] = fields[dry][i] * RISE * .02;
  const solid = matter(ground, 'ground', [1, 1, .5]); solids.push(solid);
  const u = { other: { value: pics[dry] }, turnTo: { value: 0 }, lakePic: { value: lake }, lakeAt: { value: new THREE.Vector2() }, lakeBox: { value: new THREE.Vector4(...d.box) }, lakeOn: { value: 1 }, lakeHeld: { value: 0 } };
  const skin = bending(base, solid.u), was = skin.onBeforeCompile; skin.onBeforeCompile = s => { was(s); Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D other,lakePic;uniform float turnTo,lakeOn,lakeHeld;uniform vec2 lakeAt;uniform vec4 lakeBox;')
      .replace('#include <map_fragment>', `vec3 lay=mix(texture2D(map,vMapUv),texture2D(other,vMapUv),turnTo).rgb;vec2 lq=(vMapUv-lakeAt-lakeBox.xy)/lakeBox.zw;
if(lq.x>0.&&lq.x<1.&&lq.y>0.&&lq.y<1.){vec4 l=texture2D(lakePic,lq);lay=mix(lay,l.rgb*(1.+.5*lakeHeld),l.a*lakeOn);lay+=vec3(.8)*lakeHeld*smoothstep(.02,.4,l.a)*smoothstep(.9,.5,l.a);}
diffuseColor.rgb*=lay;`) }; ground.material = skin; group.add(ground);

  /* ---------- the five pictures: the evidence, flat, in their own colours ---------- */
  const plates = pics.map((t, i) => { const a = (i - 2) * .345, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 24, 24)), w = m.geometry.attributes.uv; for (let k = 0; k < w.count; k++) w.setY(k, 1 - w.getY(k));
    m.position.set(Math.sin(a) * 8.2, 2.35, 1.6 - Math.cos(a) * 8.2); m.rotation.set(.10, -a, 0, 'YXZ'); m.scale.setScalar(1.24); m.updateMatrix(); m.matrixAutoUpdate = false; const s = matter(m, 'plate' + i, [1, 1, .02]); solids.push(s);
    m.material = bending(new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: 0xf2f2f2 }), s.u); m.userData.date = i; group.add(m); return m });
  /* thin lines from the chosen picture to the ground: this is seen from there */
  const line = new Float32Array(24), beam = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(line, 3)), new THREE.LineBasicMaterial({ color: 0xcfcec9, transparent: true, opacity: .34 })); beam.frustumCulled = false; group.add(beam);
  const corner = [[-1, 1], [1, 1], [1, -1], [-1, -1]], v = new THREE.Vector3(), beamAt = corner.map(c => new THREE.Vector3(c[0], c[1], 0).applyMatrix4(plates[dry].matrix));

  /* ---------- what all five dates say at once: every point stands at the height guessed on one of the days ---------- */
  const n = small ? 9000 : 26000, p = new Float32Array(n * 3), tone = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), k = i % 5, c = Math.min(N - 1, Math.floor(y * N)) * N + Math.min(N - 1, Math.floor(x * N)); p.set([x * 2 - 1, 1 - y * 2, fields[k][c] * RISE], i * 3); tone.set([k, Math.random()], i * 2) }
  const guess = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('which', new THREE.BufferAttribute(tone, 2)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { doubt: { value: 1 }, time: { value: 0 }, haze: { value: .02 }, tall: { value: 540 } },
    vertexShader: `attribute vec2 which;uniform float doubt,time,haze,tall;varying float a;void main(){vec3 q=position;q.z=q.z*doubt+.012*sin(time*(.6+which.y)+which.y*40.);vec4 c=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*c;float f=length(c.xyz)*haze;a=.62*doubt*exp(-f*f)*(.5+.5*which.y);gl_PointSize=clamp(.0032*length(modelViewMatrix[0].xyz)*tall*projectionMatrix[1][1]*.5/max(.001,-c.z),1.,5.);}`,
    fragmentShader: 'varying float a;void main(){vec2 c=gl_PointCoord-.5;if(dot(c,c)>.25||a<.01)discard;gl_FragColor=vec4(vec3(.88,.89,.88),a);}' })); guess.matrix.copy(ground.matrix); guess.matrixAutoUpdate = false; guess.renderOrder = 2; group.add(guess);

  /* ---------- state ---------- */
  const now = new Float32Array(N * N), target = new Float32Array(N * N), at = u.lakeAt.value, to = new THREE.Vector2(), inverse = ground.matrix.clone().invert(), plane = new THREE.Plane(), hit = new THREE.Vector3(), low = d.moves.reduce((a, m) => [Math.min(a[0], m[0]), Math.min(a[1], m[1])], [9, 9]), high = d.moves.reduce((a, m) => [Math.max(a[0], m[0]), Math.max(a[1], m[1])], [-9, -9]);
  let date = dry, up = 0, doubt = 1, held = null, stay = 0, dirty = true, tile = null, count = 0;
  const nearest = () => { let b = 0, m = 9; d.moves.forEach((q, i) => { const e = Math.hypot(q[0] - to.x, q[1] - to.y); if (e < m) { m = e; b = i } }); return b };
  const aim = () => { if (date != dry) return target.set(fields[date]);
    /* while the lake travels, neighbouring answers are mixed; where it rests there is only one */
    const w = d.moves.map(q => Math.exp(-(((q[0] - at.x) ** 2 + (q[1] - at.y) ** 2) / .0021))), s = w.reduce((a, b) => a + b, 1e-9); target.fill(0); w.forEach((q, i) => { if (q / s > .01) { const f = fields[5 + i], k = q / s; for (let c = 0; c < f.length; c++) target[c] += f[c] * k } }); if (!held && at.distanceTo(to) < .002) target.set(fields[5 + nearest()]) };
  const onLake = p => { const x = (p.x * .5 + .5 - at.x - d.box[0]) / d.box[2], y = (.5 - p.y * .5 - at.y - d.box[1]) / d.box[3]; return x > .02 && x < .98 && y > .02 && y < .98 };
  const strike = ray => { const h = ray.intersectObject(ground, false)[0]; return h ? h.point : null };       /* raycaster in world measure = measure of this space */

  now.set(fields[5]); target.set(now); solid.remap?.();
  return {
    group, solids, ground, half: [1, 1, .5], size: SIZE, box: d.box, lakeAt: () => at.toArray(), get date() { return date }, get rest() { return !held && at.distanceTo(to) < .002 },
    /* is the lake under this ray? */
    over(ray) { if (date != dry) return false; const h = strike(ray); return !!h && onLake(v.copy(h).applyMatrix4(inverse)) },
    grab(ray) { const h = strike(ray); plane.set(new THREE.Vector3(0, 1, 0), -h.y); v.copy(h).applyMatrix4(inverse); held = { x: v.x * .5 - at.x, y: -v.y * .5 - at.y } },
    drag(ray) { if (!held || !ray.ray.intersectPlane(plane, hit)) return; v.copy(hit).applyMatrix4(inverse); to.set(clamp(v.x * .5 - held.x, low[0], high[0]), clamp(-v.y * .5 - held.y, low[1], high[1])) },
    carry(p) { held ??= { x: 0, y: 0 }; to.set(clamp(p[0], low[0], high[0]), clamp(p[1], low[1], high[1])) },                 /* the same without a hand, for filming */
    release() { if (held) { held = null; stay = 30; to.set(...d.moves[nearest()]) } },
    plate(ray) { const h = ray.intersectObjects(plates, false)[0]; return h ? h.object.userData.date : -1 },
    show(i) { if (i == date) i = dry; stay = 30; skin.map = u.turnTo.value > .5 ? u.other.value : skin.map; u.other.value = pics[i]; u.turnTo.value = 0; date = i },
    place(i) { to.set(...d.moves[i]); at.copy(to) },
    /* the figure is pressed by the same ground: hand its relief on, 96 by 96 */
    attach(f) { tile = f },
    step(t, dt, close, haze, tall) {
      /* an answer stays for half a minute, also for someone who asked from far */
      stay = Math.max(0, stay - dt); close = close || !!held || stay > 0;
      const e = 1 - Math.exp(-dt * 5); at.lerp(to, held ? 1 - Math.exp(-dt * 12) : e); u.lakeHeld.value += ((held ? 1 : 0) - u.lakeHeld.value) * e; u.lakeOn.value += ((date == dry ? 1 : 0) - u.lakeOn.value) * (1 - Math.exp(-dt * 1.8)); u.turnTo.value = Math.min(1, u.turnTo.value + dt * .6);
      const want = close ? 1 : 0; up += (want - up) * (1 - Math.exp(-dt * .55)); doubt += ((close ? 0 : 1) - doubt) * (1 - Math.exp(-dt * (close ? .7 : .25)));
      guess.visible = doubt > .02; const G = guess.material.uniforms; G.doubt.value = smooth(doubt); G.time.value = t; G.haze.value = haze; G.tall.value = tall;
      corner.forEach((c, i) => { v.set(c[0], c[1], 0).applyMatrix4(plates[date].matrix); beamAt[i].lerp(v, 1 - Math.exp(-dt * 2.2)); beamAt[i].toArray(line, i * 6); v.set(c[0], c[1], 0).applyMatrix4(ground.matrix); v.toArray(line, i * 6 + 3) }); beam.geometry.attributes.position.needsUpdate = true;
      aim(); const k = 1 - Math.exp(-dt * 1.5), h = RISE * smooth(up); let moved = 0; for (let i = 0; i < now.length; i++) { const g = (target[i] - now[i]) * k; now[i] += g; const z = now[i] * h; moved = Math.max(moved, Math.abs(z - P[i * 3 + 2])); P[i * 3 + 2] = z }
      if (moved > 2e-5 || dirty) { dirty = false; const s = N / 4;                                         /* slope per unit: grid step is 2/(N-1) */
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, a = (P[(y * N + Math.min(N - 1, x + 1)) * 3 + 2] - P[(y * N + Math.max(0, x - 1)) * 3 + 2]) * s, b = (P[(Math.max(0, y - 1) * N + x) * 3 + 2] - P[(Math.min(N - 1, y + 1) * N + x) * 3 + 2]) * s, l = 1 / Math.hypot(a, b, 1); NO[i * 3] = -a * l; NO[i * 3 + 1] = -b * l; NO[i * 3 + 2] = l }
        shape.attributes.position.needsUpdate = shape.attributes.normal.needsUpdate = true; if (count++ % 6 == 0) { solid.remap(); shape.computeBoundingSphere(); tile?.(now, h / RISE) } }
    }
  }
}
