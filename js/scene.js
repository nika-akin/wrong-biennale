/* Pas Normales Landscapes: the scene. createScene(gl) returns draw(state). */

/* ---------- small matrix kit, column-major ---------- */
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o },
  trs(t, q, s) { const [x, y, z, w] = q; return new Float32Array([(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]) },
  perspective(f, a, n, r) { const k = 1 / Math.tan(f / 2); return new Float32Array([k / a, 0, 0, 0, 0, k, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]) },
  look(e, c) { const z = V.unit(V.sub(e, c)), x = V.unit(V.cross([0, 1, 0], z)), y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]) },
  /* inverse of rotation * uniform scale + translation */
  invert(m) { const s = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], o = new Float32Array(16); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[c * 4 + r] = m[r * 4 + c] / s; for (let r = 0; r < 3; r++) o[12 + r] = -(o[r] * m[12] + o[4 + r] * m[13] + o[8 + r] * m[14]); o[15] = 1; return o }
};
const V = { sub: (a, b) => a.map((x, i) => x - b[i]), dot: (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit(a) { const l = Math.hypot(...a) || 1; return a.map(x => x / l) } };
const Q = { mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], euler(x, y, z) { const h = v => [Math.sin(v / 2), Math.cos(v / 2)], [a, b] = h(x), [c, d] = h(y), [e, f] = h(z); return Q.mul(Q.mul([0, c, 0, d], [a, 0, 0, b]), [0, 0, e, f]) } };
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) };

/* ---------- the walk ---------- */
const RING = 9.5, STAY = 15;                        /* radius of the circle of landscapes, seconds per landscape */
const orbitalOf = i => [0, 1, 2][(i * 5 + 1) % 3];

function skeleton(a, t, calm) {                      /* slow swimming, freer between the landscapes */
  const s = (f, p) => Math.sin(t * f + p), k = 1 - .45 * calm, bend = {
    0: [.10 * s(.5, 0), .16 * s(.31, 1), 0], 1: [.12 * s(.5, .8), .12 * s(.37, 2), .06 * s(.4, 0)], 2: [.18 * s(.43, 2), .25 * s(.29, 1), 0],
    3: [0, 0, .10 * s(.5, 1)], 4: [.38 * s(.52, .4) * k, .2 * s(.4, 1), .30 * s(.47, 2) * k], 5: [.22 * s(.52, 0) - .1, 0, .16 * s(.6, 1)], 6: [.34 * s(.52, -.6) * k - .12, 0, .1 * s(.5, 0)], 7: [.3 * s(.52, -1.2), 0, 0],
    9: [.38 * s(.52, 2.9) * k, .2 * s(.4, 3), -.30 * s(.47, 0) * k], 10: [.22 * s(.52, 2.5) - .1, 0, -.16 * s(.6, 2)], 11: [.34 * s(.52, 1.9) * k - .12, 0, .1 * s(.5, 2)], 12: [.3 * s(.52, 1.3), 0, 0],
    13: [.34 * s(.45, .3) * k, 0, .08 * s(.4, 1)], 14: [.26 * s(.45, -.5) + .12, 0, 0], 15: [.2 * s(.45, -1.1), 0, 0], 16: [.34 * s(.45, 3.4) * k, 0, -.08 * s(.4, 2)], 17: [.26 * s(.45, 2.6) + .12, 0, 0], 18: [.2 * s(.45, 2), 0, 0] };
  const w = [], out = new Float32Array(252);
  a.bones.forEach((b, i) => { const r = bend[i] ? Q.mul(b.r, Q.euler(...bend[i])) : b.r, l = M4.trs(b.t, r, b.s); w[i] = b.p < 0 ? l : M4.mul(w[b.p], l);
    const m = M4.mul(w[i], a.bind[i]); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[(i * 3 + r) * 4 + c] = m[c * 4 + r] });
  return out
}

/* everything about one moment, from the clock alone */
function moment(t, count) {
  const step = Math.PI * 2 / count, n = t / STAY, i = Math.floor(n), f = n - i;
  const along = i + (f < .5 ? .5 * Math.pow(2 * f, 1.9) : 1 - .5 * Math.pow(2 - 2 * f, 1.9)) ;   /* slows down at each landscape */
  const pass = Math.abs(along - Math.round(along)), here = ((Math.round(along) % count) + count) % count, calm = smooth(1 - pass / .34);
  const angle = along * step, sway = .16 * Math.sin(t * .23), r = RING + 1.02 + .42 * Math.sin(Math.PI * pass) * 1.6;
  const body = [Math.sin(angle + sway * .25) * r, .10 * Math.sin(t * .31) + .28 * Math.sin(Math.PI * pass * 2) , Math.cos(angle + sway * .25) * r];
  const ca = angle - .10 + .07 * Math.sin(t * .11), cr = RING + 4.0 + .35 * Math.sin(t * .17), eye = [Math.sin(ca) * cr, .42 + .28 * Math.sin(t * .13), Math.cos(ca) * cr];
  const aim = [Math.sin(angle + .02) * (RING + .5), .02, Math.cos(angle + .02) * (RING + .5)];
  return { along, here, calm, angle, body, eye, aim }
}

function createScene(gl) {
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s };
  const program = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n) } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n) } return { p, u, a } };
  const bytes = s => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o };
  const buffer = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b };

  const land = program(SHADERS.landVertex, SHADERS.pointFragment), figure = program(SHADERS.bodyVertex, SHADERS.pointFragment), film = program(SHADERS.quadVertex, SHADERS.film);
  const L = LANDSCAPES, A = ASTRONAUT, landBuffer = buffer(bytes(L.data)), bodyBuffer = buffer(bytes(A.data)), quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const numbers = buffer(new Float32Array(Math.max(L.points, A.points)).map((_, i) => i));
  const relief = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, relief); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, L.map, L.map * L.count, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes(L.relief));
  const soft = () => { for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b) }; soft();
  const image = gl.createTexture(), depth = gl.createRenderbuffer(), target = gl.createFramebuffer(); let tw = 0, th = 0;
  const fit = (w, h) => { if (w == tw && h == th) return; tw = w; th = h; gl.bindTexture(gl.TEXTURE_2D, image); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); soft(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth) };

  /* the landscapes stand in a circle, each a little askew */
  const step = Math.PI * 2 / L.count, places = Array.from({ length: L.count }, (_, i) => { const a = i * step, r = (k, m) => (Math.sin(i * k + 1.3) * m); return M4.trs([Math.sin(a) * RING, r(2.1, .16), Math.cos(a) * RING], Q.mul(Q.euler(0, a, 0), Q.euler(-.30 + r(1.7, .16), r(2.9, .30), r(3.7, .20))), [1.86, 1.86, 1.86]) }), inverses = places.map(M4.invert);
  /* turns the figure upright, facing the viewer, one unit tall */
  const face = Math.atan2(54.8, 69.6), one = 1.22 / 100, stand = M4.mul(M4.trs([0, 0, 0], Q.euler(0, face, 0), [one, one, one]), M4.trs([-299.6, 32, -24], [0, 0, 0, 1], [1, 1, 1]));
  const attribute = (loc, n, type, norm, stride, off) => { if (loc === undefined) return; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, stride, off) };
  const off = p => { for (const k in p.a) gl.disableVertexAttribArray(p.a[k]) };

  return function draw({ time, frame, width, height, pixel, sound = 0, turn = [0, 0], quality = 1, fade = 1, dive = 0 }) {
    const m = moment(time, L.count), aspect = width / height; fit(width, height);
    /* the visitor may look around */
    const d = V.sub(m.eye, m.aim), c = Math.cos(turn[0]), s = Math.sin(turn[0]), far = aspect < 1 ? 1.45 : 1, eye = [m.aim[0] + (d[0] * c + d[2] * s) * far, m.eye[1] + turn[1] * 3, m.aim[2] + (d[2] * c - d[0] * s) * far];
    if (dive) for (const i of [0, 1, 2]) eye[i] += (m.aim[i] - eye[i]) * .8 * dive;   /* into the land */
    const view = M4.mul(M4.perspective(.80, aspect, .1, 40), M4.look(eye, m.aim)), px = pixel * height / pixel / 760;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, width, height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);

    gl.useProgram(land.p); gl.bindBuffer(gl.ARRAY_BUFFER, numbers); attribute(land.a.index, 1, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, landBuffer);
    gl.uniformMatrix4fv(land.u.view, false, view); gl.uniform3fv(land.u.body, m.body); gl.uniform1f(land.u.time, time); gl.uniform1f(land.u.sound, sound); gl.uniform1f(land.u.pixel, px * pixel);
    const settled = [];
    for (let i = 0; i < L.count; i++) { let k = Math.abs(((m.along - i) % L.count + L.count * 1.5) % L.count - L.count / 2); const near = smooth(1.12 - k * 1.18), n = Math.round(L.points * quality * (k < 1.6 ? 1 : k < 3 ? .45 : .22)); settled[i] = near;
      gl.uniformMatrix4fv(land.u.model, false, places[i]); gl.uniform1f(land.u.near, near); gl.uniform1f(land.u.orbital, orbitalOf(i)); gl.uniform1f(land.u.seed, i * .37);
      attribute(land.a.position, 3, gl.SHORT, true, 8, i * L.points * 8); attribute(land.a.normal, 2, gl.BYTE, true, 8, i * L.points * 8 + 6); for (let j = 0, l = k < 1.3 ? 3 : 1; j < l; j++) { gl.uniform1f(land.u.layer, j); gl.drawArrays(gl.POINTS, 0, n) } }
    off(land);

    const lean = Q.euler(.10 * Math.sin(time * .27) - .12 * (1 - m.calm), m.angle + .55 * Math.sin(time * .19) + .5 * (1 - m.calm), .22 * Math.sin(time * .21 + 1) - .28 * (1 - m.calm)), place = M4.mul(M4.trs(m.body, lean, [1, 1, 1]), stand);
    gl.useProgram(figure.p); gl.bindBuffer(gl.ARRAY_BUFFER, numbers); attribute(figure.a.index, 1, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bodyBuffer);
    attribute(figure.a.position, 3, gl.SHORT, true, 12, 0); attribute(figure.a.normal, 2, gl.BYTE, true, 12, 6);
    figureBones(gl, figure, attribute);
    gl.uniform4fv(figure.u.bones, skeleton(A, time, m.calm)); gl.uniformMatrix4fv(figure.u.view, false, view); gl.uniformMatrix4fv(figure.u.place, false, place); gl.uniformMatrix4fv(figure.u.inverseLand, false, inverses[m.here]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, relief); gl.uniform1i(figure.u.relief, 0); gl.uniform1f(figure.u.time, time); gl.uniform1f(figure.u.mold, m.calm); gl.uniform1f(figure.u.tile, m.here); gl.uniform1f(figure.u.tiles, L.count); gl.uniform1f(figure.u.pixel, px * pixel); gl.uniform1f(figure.u.sound, sound); gl.uniform3fv(figure.u.mid, A.mid); gl.uniform1f(figure.u.radius, A.r);
    gl.drawArrays(gl.POINTS, 0, Math.round(A.points * Math.max(.6, quality))); off(figure);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height); gl.disable(gl.DEPTH_TEST); gl.useProgram(film.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); attribute(film.a.a, 2, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, image);
    gl.uniform1i(film.u.image, 0); gl.uniform2f(film.u.size, width, height); gl.uniform1f(film.u.frame, frame % 997); gl.uniform1f(film.u.pixel, pixel); gl.uniform1f(film.u.fade, fade); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); off(film);
    return m
  }
}
/* bone numbers are whole numbers 0..20, the weight is 0..255: the shader wants them as they are and as 0..1 */
function figureBones(gl, figure, attribute) { attribute(figure.a.bone, 3, gl.UNSIGNED_BYTE, false, 12, 8) }
