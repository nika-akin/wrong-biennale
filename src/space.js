/* The open space behind the film: free movement, original colours and materials, spaces inside spaces.
   Every space holds a very small one. Whoever goes close enough shrinks with it until it is the whole world. */
import * as THREE from 'three';
import { matter, bending, pouring } from './matter.js';
import { WORLDS, RELIEF_ORDER } from './worlds.js';

export const WIDE = 12, TINY = 1 / 14;                 /* radius of a space; size of a space seen from the one around it */
const V3 = (a = [0, 0, 0]) => new THREE.Vector3(...a), next = i => (i + 1) % WORLDS.length, before = i => (i + WORLDS.length - 1) % WORLDS.length;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) };
const bytes = s => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o };

const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s) });
const picture = (url, max) => new Promise((ok, no) => { const m = new Image(); m.onload = () => { let im = m; if (Math.max(m.width, m.height) > max) { im = document.createElement('canvas'); const k = max / Math.max(m.width, m.height); im.width = m.width * k; im.height = m.height * k; im.getContext('2d').drawImage(m, 0, 0, im.width, im.height) } ok(new THREE.Texture(im)) }; m.onerror = no; m.src = url });

export function createSpace({ canvas, context, small = false, load = n => script(`data/space/${n}.js`), image = picture }) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: !small, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .02, 400); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(0, .019);
  camera.rotation.order = 'YXZ';
  /* the lights of the original piece, and one that travels with the visitor */
  scene.add(new THREE.AmbientLight(0xffffff, .9)); const sun = new THREE.DirectionalLight(0xffffff, 3.2); sun.position.set(10, 20, 10); scene.add(sun);
  const lamp = new THREE.DirectionalLight(0xffffff, 1.3); scene.add(lamp, lamp.target);

  /* ---------- things ---------- */
  const things = {};
  const thing = name => things[name] ??= (async () => {
    if (!window.SPACE_DATA?.[name]) await load(name);
    const d = window.SPACE_DATA[name], g = new THREE.BufferGeometry(), p = bytes(d.p), floor = name.startsWith('land');
    const at = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
    if (d.raw) at('position', new Float32Array(bytes(d.raw).buffer), 3); else { const q = new Int16Array(p.buffer), f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = q[i] / 32767; at('position', f, 3) }
    const i = bytes(d.i).buffer; g.setIndex(new THREE.BufferAttribute(d.wide ? new Uint32Array(i) : new Uint16Array(i), 1));
    const u = new Uint16Array(bytes(d.u).buffer), uv = new Float32Array(u.length); for (let k = 0; k < u.length; k++) uv[k] = d.ub[k % 2] + u[k] / 65535 * d.ub[2 + k % 2]; at('uv', uv, 2);
    if (d.n) at('normal', new Float32Array(new Int8Array(bytes(d.n).buffer)).map(x => x / 127), 3); else g.computeVertexNormals();
    if (d.j) { /* one direction of growth per place, so the skin never tears along its seams */
      const P = g.attributes.position.array, N = g.attributes.normal.array, sum = new Map(), key = i => `${P[i * 3].toFixed(4)},${P[i * 3 + 1].toFixed(4)},${P[i * 3 + 2].toFixed(4)}`, n = P.length / 3, G = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const k = key(i), v = sum.get(k) || [0, 0, 0]; for (let c = 0; c < 3; c++) v[c] += N[i * 3 + c]; sum.set(k, v) }
      for (let i = 0; i < n; i++) { const v = sum.get(key(i)), l = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) G[i * 3 + c] = v[c] / l } at('grow', G, 3);
      at('joint', new Float32Array(bytes(d.j)), 4); at('share', new Float32Array(bytes(d.w)).map(x => x / 255), 4) }
    const most = small ? (d.j ? 1024 : 512) : 2048, tex = async (url, colour) => { const t = await image(url, most); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t };
    const [map, fine] = await Promise.all([tex(d.colour, true), d.fine ? tex(d.fine) : null]);
    const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, metalness: floor ? .8 : d.metal, roughness: floor ? .74 : d.rough });
    if (fine) { m.normalMap = fine; m.normalMapType = d.j ? THREE.TangentSpaceNormalMap : THREE.ObjectSpaceNormalMap }
    /* the flat pictures need inner points, or they could not bend */
    if (g.index.count == 6) { const h = d.half, f = new THREE.PlaneGeometry(2 * h[0], 2 * h[1], 90, 90), w = f.attributes.uv; for (let i = 0; i < w.count; i++) w.setY(i, 1 - w.getY(i)); g.copy(f) }
    d.p = d.raw = d.i = d.u = d.n = d.colour = d.fine = null; delete window.SPACE_DATA[name];
    return { g, m, half: d.half }
  })();

  /* ---------- the figure ---------- */
  const A = ASTRONAUT, L = LANDSCAPES, relief = new THREE.DataTexture(bytes(L.relief), L.map, L.map * L.count, THREE.RedFormat);
  if (!renderer.capabilities.isWebGL2) relief.format = THREE.LuminanceFormat;
  relief.magFilter = relief.minFilter = THREE.LinearFilter; relief.unpackAlignment = 1; relief.needsUpdate = true;
  const ONE = 2.3 / 100, stand = new THREE.Matrix4().makeRotationY(Math.atan2(54.8, 69.6)).scale(V3([ONE, ONE, ONE])).multiply(new THREE.Matrix4().makeTranslation(-299.6, 32, -24));
  const skin = (m, own) => { const c = m.clone(); c.onBeforeCompile = s => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
attribute vec4 joint, share; attribute vec3 grow; uniform vec4 bones[63]; uniform mat4 toLand; uniform sampler2D relief; uniform float tile, tiles, mold, beat, unit;
vec3 turn(int i,vec4 v){return vec3(dot(bones[i],v),dot(bones[i+1],v),dot(bones[i+2],v));}
vec3 limbs(vec4 v){return turn(int(joint.x+.5)*3,v)*share.x+turn(int(joint.y+.5)*3,v)*share.y+turn(int(joint.z+.5)*3,v)*share.z+turn(int(joint.w+.5)*3,v)*share.w;}
float land(vec2 p){vec2 u=clamp(p*.5+.5,.02,.98);return texture2D(relief,vec2(u.x,(tile+u.y)/tiles)).r;}`)
    .replace('#include <beginnormal_vertex>', `vec3 bodyAt=limbs(vec4(position,1.)),objectNormal=normalize(limbs(vec4(normal,0.)));
vec2 on=(toLand*vec4(bodyAt,1.)).xy;float e=.035,h=land(on),hx=land(on+vec2(e,0.))-h,hy=land(on+vec2(0.,e))-h;
bodyAt+=normalize(limbs(vec4(grow,0.)))*(max(h-.5,-.13)*.15*mold+.008*beat*sin(position.y*60.))/unit;
{vec3 T=normalize(cross(vec3(0.,1.,.01),objectNormal)),B=cross(objectNormal,T);objectNormal=normalize(objectNormal-(T*hx+B*hy)*5.*mold);}
#ifdef USE_TANGENT
vec3 objectTangent=vec3(tangent.xyz);
#endif`).replace('#include <begin_vertex>', 'vec3 transformed=bodyAt;') }; return c };

  /* ---------- small things made here: the sea and the electron cloud of the original ---------- */
  const seaMaterial = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, amp: { value: 0 } }, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: `uniform float time,amp;varying float far,high;void main(){vec3 p=position;far=length(p.xz)/${(WIDE * 1.05).toFixed(1)};high=sin(p.x*.6+time*.8)*.22+sin(p.z*.6+time*.6)*.22+amp*.5;p.y+=high;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying float far,high;void main(){float g=.09+.16*(high+.5);gl_FragColor=vec4(vec3(g),.55*(1.-smoothstep(.45,1.,far)));}` });
  const seaShape = new THREE.PlaneGeometry(WIDE * 2.1, WIDE * 2.1, 72, 72).rotateX(-Math.PI / 2);
  const cloudOf = kind => { const n = small ? 3500 : 6000, a = new Float32Array(n * 3), R = Math.random; for (let i = 0; i < n; i++) { let v = V3([R() - .5, R() - .5, R() - .5]); while (v.lengthSq() > .25 || v.lengthSq() < 1e-6) v.set(R() - .5, R() - .5, R() - .5); v.normalize();
      const w = kind == 0 ? 1 : kind == 1 ? v.y * v.y : Math.abs(v.x * v.x - v.z * v.z); if (R() > w * 1.1) { i--; continue } const r = (kind ? .25 + w : 1) * Math.pow(R(), .5) * 1.5; a.set([v.x * r, v.y * r, v.z * r], i * 3) }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)) };
  const clouds = [0, 1, 2].map(cloudOf);

  /* ---------- a space ---------- */
  const built = {};
  const build = i => built[i] ??= (() => {
    const w = WORLDS[i], group = new THREE.Group(), lands = [], solids = []; group.matrixAutoUpdate = false; scene.add(group); group.visible = false;
    const sea = new THREE.Mesh(seaShape, seaMaterial); sea.position.y = w.sea; group.add(sea);
    const cloud = new THREE.Points(clouds[i % 3], new THREE.PointsMaterial({ size: small ? 1.4 : 1.2, sizeAttenuation: false, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); cloud.position.set(...w.inner); cloud.scale.setScalar(WIDE * TINY); group.add(cloud);
    const own = { bones: { value: new Float32Array(252) }, toLand: { value: new THREE.Matrix4() }, relief: { value: relief }, tile: { value: 0 }, tiles: { value: L.count }, mold: { value: 0 }, beat: { value: 0 }, unit: { value: ONE } };
    const space = { w, group, cloud, own, lands, solids, body: null, at: V3(), pull: V3(), lean: V3(), ready: null };
    space.ready = Promise.all([...w.things.map(async ([name, at, turn, size]) => { const t = await thing(name), mesh = new THREE.Mesh(t.g); mesh.position.set(...at); mesh.rotation.set(...turn); mesh.scale.setScalar(size); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; const solid = matter(mesh, name, t.half); mesh.material = bending(t.m, solid.u); solids.push(solid); group.add(mesh);
        if (name == 'skull') { mesh.visible = false; solid.water = pouring(t.g, t.m.map, solid.u, (-3 - at[1]) / size, small); solid.water.position.copy(mesh.position); solid.water.rotation.copy(mesh.rotation); solid.water.scale.copy(mesh.scale); group.add(solid.water) }
        const k = RELIEF_ORDER.indexOf(+name.slice(4)); if (k >= 0) lands.push({ k, mesh, at: mesh.position.clone(), size, inverse: mesh.matrix.clone().invert(), half: t.half }) }),
      thing('astronaut').then(t => { space.body = new THREE.Mesh(t.g, skin(t.m, own)); space.body.frustumCulled = false; space.body.matrixAutoUpdate = false; group.add(space.body) })]);
    return space
  })();

  const spin = new THREE.Matrix4(), hold = new THREE.Matrix4(), near = V3(), tmp2 = V3(), away = V3(), VISIT = 19;
  function live(space, t, dt, sound, seed) {           /* the figure drifts, looks for land, and takes on its relief */
    const [a, b, c] = space.w.path, own_t = t - (space.lag = (space.lag || 0) + (space.held ? dt : 0)), s = own_t * .055 + seed;   /* its own time stands still while it is held */
    space.at.set(a[0] + b[0] * Math.sin(s * 1.3), a[1] + b[1] * Math.sin(s * 2.1 + 1), a[2] + b[2] * Math.cos(s * 1.3 + c));
    /* now and then it visits something and leans on it */
    const guests = space.solids.filter(o => space.w.visit.includes(o.name)).sort((a, b) => space.w.visit.indexOf(a.name) - space.w.visit.indexOf(b.name));
    if (guests.length) { const n = (own_t + seed * 5) / VISIT, g = guests[Math.floor(n) % guests.length], f = n - Math.floor(n); space.at.lerp(g.door(tmp2.set(...a), own_t, near), smooth(f / .42) * (1 - smooth((f - .62) / .38))) }
    /* in the hand it is exactly where the hand is; afterwards it finds its way back slowly */
    if (space.held) { space.pull.copy(space.held.goal).sub(space.at); space.clear = 0 } else space.pull.multiplyScalar(Math.exp(-dt * .22));
    space.clear = Math.min(1, (space.clear ?? 1) + dt * .25); space.at.add(space.pull);
    /* it keeps clear of the small space, where it would be a giant */
    if (!space.held) { near.copy(space.at).sub(tmp2.set(...space.w.inner)); const d = near.length(); if (d < 3.1) space.at.addScaledVector(near.divideScalar(d || 1), (3.1 - d) * .9 * smooth(space.clear)) }
    /* touch: things give way, and push back a little */
    away.set(0, 0, 0); for (const o of space.solids) o.feel(space.at, dt, away); space.lean.lerp(away, 1 - Math.exp(-dt * 6)); space.at.add(space.lean);
    for (const o of space.solids) if (o.water) { const u = o.water.material.uniforms; u.time.value = t; u.more.value = o.force; u.haze.value = scene.fog.density; u.tall.value = renderer.domElement.height }
    if (!space.body) return;
    let best = null, far = 1e9; for (const l of space.lands) { near.copy(space.at).applyMatrix4(l.inverse); const d = Math.hypot(Math.max(0, Math.abs(near.x) - l.half[0]), Math.max(0, Math.abs(near.y) - l.half[1]), near.z) * l.size; if (d < far) { far = d; best = l } }
    const o = space.own, want = best ? smooth(1.25 - far / 5.5) : 0;
    /* first let go of one land, then take on the next */
    if (best && best !== space.land) { o.mold.value *= Math.exp(-dt * 1.6); if (o.mold.value < .06 || !space.land) space.land = best } else o.mold.value += (want - o.mold.value) * (1 - Math.exp(-dt * .9));
    hold.makeRotationFromEuler(new THREE.Euler(.22 * Math.sin(s * 3.1), s * 1.1 + .4 * Math.sin(s * 1.9), .3 * Math.sin(s * 2.3))).setPosition(space.at).multiply(stand); space.body.matrix.copy(hold);
    if (space.land) { o.tile.value = space.land.k; o.toLand.value.copy(space.land.inverse).multiply(hold); const h = space.land.half; spin.makeScale(1.6 / h[0], 1.6 / h[1], 1); o.toLand.value.premultiply(spin) }
    o.beat.value = sound; o.bones.value.set(skeleton(A, t + seed * 9, o.mold.value))
  }

  /* ---------- the visitor ---------- */
  const me = { world: 0, depth: 0, at: V3(WORLDS[0].start), yaw: WORLDS[0].yaw, pitch: -.1, wantYaw: WORLDS[0].yaw, wantPitch: -.1, go: null, speed: V3() }, push = V3(), dir = V3(), tmp = V3();
  const inner = i => V3(WORLDS[i].inner);
  const pace = () => { const d = me.at.distanceTo(inner(me.world)), edge = WIDE * TINY, k = clamp(TINY + (d - edge) / (4.2 - edge) * (1 - TINY), TINY, 1), r = me.at.length(); if (r <= WIDE) return k; const o = r * TINY; return Math.max(1, clamp(TINY + (o - edge) / (4.2 - edge) * (1 - TINY), TINY, 1) / TINY) };
  const carry = f => { f(me.at); if (me.go) f(me.go.at) };
  function cross() {                                   /* change of world: nothing jumps, only the unit of measure changes */
    const c = inner(me.world);
    if (me.at.distanceTo(c) < WIDE * TINY * .96 && built[next(me.world)]) { carry(v => v.sub(c).divideScalar(TINY)); me.speed.divideScalar(TINY); me.world = next(me.world); me.depth++; return true }
    if (me.at.length() > WIDE * 1.04 && built[before(me.world)]) { const o = before(me.world); carry(v => v.multiplyScalar(TINY).add(inner(o))); me.speed.multiplyScalar(TINY); me.world = o; me.depth--; return true }
  }
  const place = () => { for (const k in built) built[k].group.visible = false; const c = inner(me.world), o = before(me.world), n = next(me.world);
    const put = (i, s, at) => { const b = built[i]; if (!b) return; b.group.visible = true; b.group.matrix.makeScale(s, s, s).setPosition(at) };
    put(o, 1 / TINY, inner(o).divideScalar(-TINY)); put(n, TINY, c); put(me.world, 1, V3()) };
  const gather = async () => { const w = me.world; await build(w).ready; if (!built[next(w)]) await build(next(w)).ready; if (!built[before(w)]) await build(before(w)).ready };

  const ray = new THREE.Raycaster(), eye = (x, y) => { camera.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(x, y), camera); return ray.ray };
  const api = {
    me, camera, scene, renderer, built,
    ready: () => build(0).ready.then(() => { gather() }),
    /* x and y from -1 to 1 */
    onFigure(x, y) { const s = built[me.world], r = eye(x, y); return !!s?.body && r.distanceToPoint(s.at) < .75 && r.direction.dot(tmp.copy(s.at).sub(r.origin)) > 0 },
    grab(x, y) { const s = built[me.world], r = eye(x, y); s.held = { d: s.at.distanceTo(r.origin), from: r.at(s.at.distanceTo(r.origin), V3()), start: s.at.clone(), goal: s.at.clone() } },
    drag(x, y) { const s = built[me.world], r = eye(x, y); if (s?.held) { s.held.goal.copy(s.held.start).add(r.at(s.held.d, tmp).sub(s.held.from)).clampLength(0, WIDE) } },
    release() { for (const k in built) built[k].held = null },
    look(dx, dy) { me.wantYaw += dx; me.wantPitch = clamp(me.wantPitch + dy, -1.4, 1.4); if (me.go) me.go.turn = null },
    /* go to what was touched; the small space is easy to hit */
    touch(x, y) { const r = eye(x, y), c = inner(me.world), toC = r.distanceToPoint(c), s = built[me.world];
      if (toC < Math.max(1.3 * WIDE * TINY, c.distanceTo(r.origin) * .05) && r.direction.dot(tmp.copy(c).sub(r.origin)) > 0) return api.enter();
      const hit = s && ray.intersectObjects(s.lands.map(l => l.mesh).concat(s.group.children.filter(m => m.isMesh && m.geometry !== seaShape && m !== s.body)), false)[0];
      const d = hit ? Math.max(0, hit.distance - 2.2) : 5; me.go = { at: r.at(Math.min(d, 14), V3()).clampLength(0, WIDE * .92) } },
    enter() { const w = WORLDS[next(me.world)]; me.go = { at: V3(w.start).multiplyScalar(TINY).add(inner(me.world)), turn: w.yaw } },
    out() { const o = before(me.world), w = WORLDS[o]; me.go = { at: V3(w.start).sub(inner(o)).divideScalar(TINY), turn: w.yaw } },
    push(a) { me.go = null; me.speed.addScaledVector(camera.getWorldDirection(tmp), a * pace()) },
    step({ time, dt, sound = 0, keys = {} }) {
      const k = pace(), ease = 1 - Math.exp(-dt * 7); me.yaw += (me.wantYaw - me.yaw) * ease; me.pitch += (me.wantPitch - me.pitch) * ease;
      camera.rotation.set(me.pitch, me.yaw, .012 * Math.sin(time * .21)); push.set((keys.right || 0) - (keys.left || 0), 0, (keys.back || 0) - (keys.ahead || 0)); if (push.lengthSq() || keys.up || keys.down) me.go = null;
      push.clampLength(0, 1.6).applyEuler(camera.rotation); push.y += (keys.up || 0) - (keys.down || 0);
      if (me.go) { dir.copy(me.go.at).sub(me.at); const d = dir.length(); if (d < .03 * k) me.go = null; else { push.copy(dir).divideScalar(d).multiplyScalar(Math.min(1.5, d / k * .45)); if (me.go.turn != null) { const a = Math.atan2(Math.sin(me.go.turn - me.wantYaw), Math.cos(me.go.turn - me.wantYaw)); me.wantYaw += a * (1 - Math.exp(-dt * .8)); me.wantPitch += (-.1 - me.wantPitch) * (1 - Math.exp(-dt * .8)) } } }
      me.speed.lerp(push.multiplyScalar(3.4 * k), 1 - Math.exp(-dt * 3.2)); me.at.addScaledVector(me.speed, dt);
      if (cross()) gather(); place();
      const kk = pace(); camera.position.copy(me.at); camera.near = .03 * kk; camera.far = 420 * kk; camera.updateProjectionMatrix(); scene.fog.density = .019 / kk;
      lamp.position.copy(me.at); lamp.target.position.copy(me.at).add(camera.getWorldDirection(tmp)); lamp.target.updateMatrixWorld();
      seaMaterial.uniforms.time.value = time; seaMaterial.uniforms.amp.value += (sound - seaMaterial.uniforms.amp.value) * .1;
      for (const i of [before(me.world), next(me.world), me.world]) { const s = built[i]; if (!s) continue; live(s, time, dt, sound, i * 7.3); s.cloud.rotation.y = time * .05; const d = i == me.world ? me.at.distanceTo(inner(i)) / (WIDE * TINY) : 99; s.cloud.visible = i != before(me.world); s.cloud.material.opacity = (.24 + .06 * Math.sin(time * 1.4)) * smooth((d - 1) / 3.2) * (i == me.world ? 1 : 0); s.cloud.scale.setScalar(WIDE * TINY * (1 + .25 * sound)) }
    },
    size(w, h, ratio) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 78 : 62; camera.updateProjectionMatrix() },
    draw() { renderer.render(scene, camera) }
  };
  return api
}

export { DataTexture, LinearFilter } from 'three';
