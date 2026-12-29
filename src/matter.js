/* Matter: things give way where the figure touches them, send out a slow ring, and swing back. Nothing is ever damaged. */
import * as THREE from 'three';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const REACH = 1.35, BODY = .62;                         /* width of a dent; how thick the figure is */

/* shared by surfaces and by the points of the skull */
export const DENT = `uniform vec3 dentAt, dentWay; uniform float dentDeep, dentWide, ringAge, ringDeep, flatThing;
float dent(vec3 p,out vec3 slope){ vec3 v=p-dentAt; v.z*=1.-flatThing; float d=length(v)+1e-5, q=d/dentWide, g=exp(-q*q);
  float k=4.2/dentWide, front=smoothstep(0.,.8,ringAge*1.5-q), e=ringDeep*exp(-q*.55)*front, w=k*d-ringAge*6.3;
  slope=v/d*(-2.*q/dentWide*g*dentDeep+e*k*cos(w)); return dentDeep*g+e*sin(w); }`;

export function matter(mesh, name, half) {
  const size = mesh.scale.x, u = { dentAt: { value: new THREE.Vector3() }, dentWay: { value: new THREE.Vector3(0, 0, -1) }, dentDeep: { value: 0 }, dentWide: { value: REACH / size }, ringAge: { value: 9 }, ringDeep: { value: 0 }, flatThing: { value: 0 } };
  const cave = name == 'cave', round = cave || ['skull', 'cell', 'eye', 'roots', 'veins'].includes(name), P = mesh.geometry.attributes.position.array, N = 24; u.flatThing.value = round ? 0 : 1;
  /* a coarse map of where the surface is, front and back */
  let front, back;
  if (!round) { front = new Float32Array(N * N).fill(-9); back = new Float32Array(N * N).fill(9);
    for (let i = 0; i < P.length; i += 3) { const c = clamp(Math.floor((P[i] / half[0] * .5 + .5) * N), 0, N - 1) + N * clamp(Math.floor((P[i + 1] / half[1] * .5 + .5) * N), 0, N - 1); front[c] = Math.max(front[c], P[i + 2]); back[c] = Math.min(back[c], P[i + 2]) }
    for (const m of [front, back]) { const full = m.map(v => Math.abs(v) > 8 ? 0 : v); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const c = clamp(x + a, 0, N - 1) + N * clamp(y + b, 0, N - 1); if (Math.abs(m[c]) < 8) { s += full[c]; n++ } } full[x + N * y + N * N * 0] = n ? s / n : 0 } m.set(full) } }
  /* the cave is felt by its walls, not by its outline */
  const walls = []; if (cave) for (let i = 0; i < P.length; i += 3 * 23) walls.push(P[i], P[i + 1], P[i + 2]);
  const wall = () => { let k = 0, m = 1e9; for (let i = 0; i < walls.length; i += 3) { const d = (walls[i] - b.x) ** 2 + (walls[i + 1] - b.y) ** 2 + (walls[i + 2] - b.z) ** 2; if (d < m) { m = d; k = i } } where.set(walls[k], walls[k + 1], walls[k + 2]); return Math.sqrt(m) };
  const read = (m, x, y) => { const f = clamp((x / half[0] * .5 + .5) * N - .5, 0, N - 1.001), g = clamp((y / half[1] * .5 + .5) * N - .5, 0, N - 1.001), a = Math.floor(f), b = Math.floor(g), s = f - a, t = g - b; return (m[a + N * b] * (1 - s) + m[a + 1 + N * b] * s) * (1 - t) + (m[a + N * (b + 1)] * (1 - s) + m[a + 1 + N * (b + 1)] * s) * t };
  const inverse = mesh.matrix.clone().invert(), turn = new THREE.Matrix3().setFromMatrix4(mesh.matrix), b = new THREE.Vector3(), way = new THREE.Vector3(), where = new THREE.Vector3(), radius = (half[0] + half[1] + half[2]) / 3 * .82;
  let speed = 0, side = 0, touching = false;
  const it = { u, mesh, name, round, force: 0, struck: 0, point: new THREE.Vector3(),
    /* where the figure comes to rest when it visits this thing; `from` is where it comes from */
    door(from, t, out) { if (cave) return out.set(.30 * Math.sin(t * .05), -.18 + .12 * Math.sin(t * .07), .05).applyMatrix4(mesh.matrix); if (round) { out.copy(from).sub(mesh.position).normalize().multiplyScalar(radius * size + BODY * .25); return out.add(mesh.position) }
      b.copy(from).applyMatrix4(inverse); const s = b.z < 0 ? -1 : 1, x = half[0] * .42 * Math.sin(t * .11), y = half[1] * .36 * Math.sin(t * .07 + 1); return out.set(x, y, read(s > 0 ? front : back, x, y) + s * BODY * .25 / size).applyMatrix4(mesh.matrix) },
    /* one step: is the figure touching? how deep? `away` receives the push on the figure, in the measure of the space */
    feel(at, dt, away, pace = .5) {
      b.copy(at).applyMatrix4(inverse); const r = BODY / size; let deep = 0;
      if (cave) { const d = wall(); deep = Math.min(r - d, r * .8); way.copy(where).sub(b).multiplyScalar(1 / (d || 1)) }
      else if (round) { const d = b.length() || 1e-3; deep = radius + r - d; way.copy(b).multiplyScalar(-1 / d); where.copy(way).multiplyScalar(-radius) }
      else if (Math.abs(b.x) < half[0] * 1.03 && Math.abs(b.y) < half[1] * 1.03) { const F = read(front, b.x, b.y), B = read(back, b.x, b.y); if (b.z > F + r) side = 1; else if (b.z < B - r) side = -1; else if (!side) side = b.z > (F + B) / 2 ? 1 : -1;
        deep = Math.min(r - (side > 0 ? b.z - F : B - b.z), r * 2.4); way.set(0, 0, -side); where.set(b.x, b.y, side > 0 ? F : B) }
      const now = deep > 0, wide = REACH / size;
      if (now) { const far = where.distanceTo(u.dentAt.value), quiet = Math.abs(u.dentDeep.value) < .02 / size;
        if (!touching && u.ringAge.value > 1.6) { it.struck = Math.max(.12, pace); it.point.copy(where).applyMatrix4(mesh.matrix); u.ringAge.value = 0; if (quiet) { u.dentAt.value.copy(where); u.dentWay.value.copy(way) } }
        const f = 1 - Math.exp(-dt * 5); u.dentAt.value.lerp(where, f); u.dentWay.value.lerp(way, f).normalize(); if (far < wide * 2) deep *= 1; away.addScaledVector(way.applyMatrix3(turn).normalize(), -deep * size * .3) }
      touching = now; it.force += ((now ? 1 : 0) - it.force) * (1 - Math.exp(-dt * (now ? 3 : .5)));
      /* a soft spring: gives way slowly, swings a little when released */
      const want = now ? Math.min(deep * 1.7, .62 / size) : 0, n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; for (let i = 0; i < n; i++) { speed += (34 * (want - u.dentDeep.value) - (now ? 9 : 2.6) * speed) * h; u.dentDeep.value += speed * h }
      u.ringAge.value += dt; u.ringDeep.value = (round ? .06 : .085) / size * Math.exp(-u.ringAge.value * .75)
    } };
  return it
}

/* lets an ordinary material bend */
export const bending = (material, u) => { const m = material.clone(); m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DENT + '\nvarying vec3 bendSlope, bendWay; varying float bendShade;')
    .replace('#include <begin_vertex>', 'vec3 slope;float bend=dent(position,slope);vec3 transformed=position+dentWay*bend;mat3 only=normalMatrix/length(normalMatrix[0]);bendSlope=only*slope;bendWay=only*dentWay;vec3 off=position-dentAt;off.z*=1.-flatThing;bendShade=exp(-dot(off,off)/(dentWide*dentWide)*1.5)*clamp(dentDeep/dentWide*2.4,-.35,1.)+length(slope)*.12*sign(bend);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 bendSlope, bendWay; varying float bendShade;')
    .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=clamp(1.-.62*bendShade,.25,1.3);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal-dot(normal,bendWay)*bendSlope);') }; return m };

/* ---------- the skull as water ---------- */
export function pouring(geometry, map, u, { floor, small, lip, spread, threads, water, share, points: many }) {
  const P = geometry.attributes.position.array, N = geometry.attributes.normal.array, U = geometry.attributes.uv.array, I = geometry.index.array, T = I.length / 3, n = Math.round(many * (small ? .33 : 1));
  const sum = new Float32Array(T), v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; let all = 0;
  for (let t = 0; t < T; t++) { const [a, b, c] = [v(I[t * 3]), v(I[t * 3 + 1]), v(I[t * 3 + 2])], x = b.map((q, k) => q - a[k]), y = c.map((q, k) => q - a[k]); all += Math.hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]); sum[t] = all }
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3), w = new Float32Array(n * 2), r = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const s = (i + Math.random()) / n * all; let lo = 0, hi = T - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < s) lo = m + 1; else hi = m } let a = Math.random(), b = Math.random(); if (a + b > 1) { a = 1 - a; b = 1 - b }
    const k = [I[lo * 3], I[lo * 3 + 1], I[lo * 3 + 2]], c = [1 - a - b, a, b]; for (let j = 0; j < 3; j++) { for (let e = 0; e < 3; e++) { p[i * 3 + e] += c[j] * P[k[j] * 3 + e]; q[i * 3 + e] += c[j] * N[k[j] * 3 + e] } w[i * 2] += c[j] * U[k[j] * 2]; w[i * 2 + 1] += c[j] * U[k[j] * 2 + 1] } for (let e = 0; e < 4; e++) r[i * 4 + e] = Math.random() }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(w, 2)); g.setAttribute('chance', new THREE.BufferAttribute(r, 4));
  const uniforms = { ...u, skin: { value: map }, time: { value: 0 }, more: { value: 0 }, ground: { value: floor }, lip: { value: lip }, spread: { value: spread }, threads: { value: threads }, share: { value: share }, dye: { value: new THREE.Color(...water) }, tall: { value: 540 }, haze: { value: .02 } };
  const m = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: true,
    vertexShader: DENT + `
attribute vec4 chance; uniform sampler2D skin; uniform float time, more, ground, tall, haze, lip, spread, threads, share; uniform vec3 dye; varying vec4 tone;
void main(){
  vec3 slope,p=position,n=normalize(normal);
  /* the whole head sags and breathes a little */
  float low=smoothstep(.5,-.9,p.y); p.y-=.10*low*(1.+.5*sin(time*.5+p.x*3.)); p.xz*=1.+.05*low*sin(time*.4+p.y*5.); p+=n*.012*sin(time*.9+p.y*9.+p.x*5.);
  float bend=dent(p,slope); p+=dentWay*bend;
  float clear=1., wet=0.;
  /* some of the points run: down over the bone, together into threads, down through the air, out over the land */
  if(chance.x<share+.33*more){
    float life=fract(time*(.052+.02*chance.y)+chance.z), run=smoothstep(.22,.55,life), fall=max(0.,life-.46)/.34;
    float thread=floor(fract(atan(p.z,p.x)/6.2832+.5)*threads), a=(thread+.5)/threads*6.2832-3.1416, s=spread*(1.+.53*fract(thread*.618));
    vec2 to=vec2(cos(a),sin(a))*s+.018*vec2(sin(time*1.3+thread*2.+p.y*4.),cos(time*1.1+thread*3.))+(chance.yw-.5)*.035;
    float edge=lip-.10*fract(thread*.37); 
    vec3 o=p; o.y=mix(p.y,min(p.y,edge),run*run); float in_=smoothstep(.35,1.,run); vec2 rim=p.xz*(1.+.12*sin(run*3.14)); o.xz=mix(rim,to,in_);
    float y=o.y-fall*fall*2.6-.12*fall; float down=clamp((o.y-ground)/2.6,0.,4.), landed=max(0.,fall-sqrt(down));
    o.xz+=(.012+.02*fall)*sin(vec2(9.,11.)*y+time*vec2(4.,3.3)+thread);
    if(y<ground){ y=ground+.012+.05*exp(-landed*9.)*abs(sin(landed*22.))*chance.w; vec2 out_=normalize(chance.yw-.5+.001)*(.25+.9*chance.w)*sqrt(landed)*.95; o.xz+=out_; }
    p=vec3(o.x,y,o.z); wet=run; clear=smoothstep(0.,.10,life)*(1.-smoothstep(.86,1.,life)); }
  vec4 c=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*c; float scale=length(modelViewMatrix[0].xyz);
  vec3 q=normalize(normalMatrix*(n-dot(n,dentWay)*slope)); float light=.30+.75*max(0.,dot(q,normalize(vec3(.35,.7,.6))))+.22*pow(1.-abs(q.z),2.);
  vec3 bone=texture2D(skin,uv).rgb; vec3 water=mix(bone,dye,.35)*(.75+.7*pow(chance.w,6.));
  light*=mix(.10,1.,smoothstep(-.1,.4,q.z)); float d=length(c.xyz)*haze; tone=vec4(mix(bone*light,water,wet)*exp(-d*d),clear);
  gl_PointSize=clamp((wet>.5?.0090:.0112)*scale*tall*projectionMatrix[1][1]*.5/max(.001,-c.z),1.,14.);
}`, fragmentShader: `varying vec4 tone; void main(){vec2 c=gl_PointCoord-.5;if(dot(c,c)>.25||tone.a<.02)discard;gl_FragColor=tone;
#include <colorspace_fragment>
}` });
  const points = new THREE.Points(g, m); points.frustumCulled = false; return points
}
