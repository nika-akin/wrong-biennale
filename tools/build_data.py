"""Turns the original meshes into light point clouds.

Input:  models/tmp1.glb ... tmp15.glb  and the astronaut as .bin files (positions, joints, weights, faces)
Output: data/landscapes.js, data/astronaut.js

Each landscape becomes points on its surface (area-weighted), in its own frame: u and v along the sheet,
w across it. A small height map of every sheet is stored too, because the relief is what presses into the body.
"""
import base64, json, struct, sys
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
ORDER = [4, 3, 8, 12, 2, 1, 10, 9, 14, 6, 15, 7, 13, 5]      # 11 is identical to 9
POINTS, MAP = 46000, 96
rng = np.random.default_rng(7)

def load(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); start = 28 + n
    V, I, k = [], [], 0
    def read(i):
        a = j['accessors'][i]; view = j['bufferViews'][a['bufferView']]
        kind = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; c = {'SCALAR': 1, 'VEC3': 3}[a['type']]
        return np.frombuffer(b, kind, a['count'] * c, start + view.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    for mesh in j['meshes']:
        for p in mesh['primitives']:
            v = read(p['attributes']['POSITION']); V.append(v); I.append(read(p['indices']).reshape(-1, 3).astype(np.int64) + k); k += len(v)
    return np.concatenate(V).astype(float), np.concatenate(I)

def sample(V, I, n, *extra):
    a, b, c = V[I[:, 0]], V[I[:, 1]], V[I[:, 2]]; N = np.cross(b - a, c - a); A = np.linalg.norm(N, axis=1)
    q = rng.choice(len(I), n, p=A / A.sum()); u, v = rng.random(n), rng.random(n); m = u + v > 1; u[m], v[m] = 1 - u[m], 1 - v[m]
    return a[q] + (b[q] - a[q]) * u[:, None] + (c[q] - a[q]) * v[:, None], N[q] / np.maximum(A[q], 1e-15)[:, None], I[q, 0]

i16 = lambda x: np.round(np.clip(x, -1, 1) * 32767).astype('<i2')
def octa(n):
    n = n / np.abs(n).sum(1, keepdims=True); xy = n[:, :2].copy(); neg = n[:, 2] < 0
    xy[neg] = (1 - np.abs(n[neg][:, [1, 0]])) * np.where(n[neg][:, :2] >= 0, 1, -1); return np.round(xy * 127).astype('i1')
pack = lambda *c: np.concatenate([np.ascontiguousarray(x).view('u1').reshape(len(x), -1) for x in c], 1).tobytes()
b64 = lambda b: base64.b64encode(b).decode()

blob, maps = b'', []
for k in ORDER:
    V, I = load(f'{SRC}/tmp{k}.glb'); P, N, _ = sample(V, I, POINTS)
    c = P.mean(0); E = np.linalg.eigh(np.cov((P - c).T))[1][:, ::-1]            # u, v, w by extent
    q = (P - c) @ E[:, :2]                                                          # turn u and v along the edges of the sheet
    box = lambda a: np.ptp(np.quantile(q @ np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]), [.005, .995], axis=0), axis=0)
    a = min(np.linspace(0, np.pi / 2, 91), key=lambda a: np.prod(box(a))); a += np.pi / 2 if box(a)[0] < box(a)[1] else 0
    E[:, :2] = E[:, :2] @ np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
    if E[1, 1] < 0: E[:, 1] *= -1
    E[:, 2] = np.cross(E[:, 0], E[:, 1]); L, M = (P - c) @ E, N @ E
    rough = [np.abs(M[M[:, 2] * s > .2][:, 2]).mean() for s in (1, -1)]             # the rougher side looks outwards
    if rough[1] < rough[0]: L[:, [0, 2]] *= -1; M[:, [0, 2]] *= -1
    L -= (L.max(0) + L.min(0)) / 2; L /= np.abs(L).max()
    blob += pack(i16(L), octa(M))
    g = np.full((MAP, MAP), -9.); x = np.clip(((L[:, 0] * .5 + .5) * MAP).astype(int), 0, MAP - 1); y = np.clip(((L[:, 1] * .5 + .5) * MAP).astype(int), 0, MAP - 1)
    np.maximum.at(g, (y, x), L[:, 2]); hole = g < -5; lo, hi = np.percentile(g[~hole], [2, 98])
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    idx = distance_transform_edt(hole, return_distances=False, return_indices=True); g = g[tuple(idx)]; g = gaussian_filter((np.clip(g, lo, hi) - lo) / max(hi - lo, 1e-6), .8)
    maps.append(np.round(g * 255).astype('u1')); print('landscape', k, 'extent', np.ptp(L, axis=0).round(2), 'empty', round(hole.mean(), 2))
open(f'{OUT}/landscapes.js', 'w').write('const LANDSCAPES=' + json.dumps(dict(count=len(ORDER), points=POINTS, map=MAP, data=b64(blob), relief=b64(np.stack(maps).tobytes())), separators=(',', ':')) + ';\n')

# the figure: points in bind space, two strongest bones each, and the skeleton
S = SRC + '/astronaut'
V = np.fromfile(S + '/a_v.bin', '<f4').reshape(-1, 3).astype(float); J = np.fromfile(S + '/a_j.bin', '<u2').reshape(-1, 4); W = np.fromfile(S + '/a_w.bin', '<f4').reshape(-1, 4)
I = np.fromfile(S + '/a_i.bin', '<u4').reshape(-1, 3).astype(int); IB = np.fromfile(S + '/a_ib.bin', '<f4').reshape(-1, 16); A = json.load(open(S + '/a.json'))
P, N, near = sample(V, I, 52000); mid, r = (V.max(0) + V.min(0)) / 2, np.abs(V - (V.max(0) + V.min(0)) / 2).max(); o = np.argsort(-W[near], 1)[:, :2]
j2, w2 = np.take_along_axis(J[near], o, 1), np.take_along_axis(W[near], o, 1); w = w2[:, 0] / np.maximum(w2.sum(1), 1e-9)
data = pack(i16((P - mid) / r), octa(N), j2.astype('u1'), np.round(w * 255).astype('u1')[:, None], np.zeros((len(P), 1), 'u1'))
bones = []
for i in A['joints']:
    n = A['nodes'][i]; bones.append(dict(p=A['joints'].index(n['p']) if n['p'] in A['joints'] else -1, t=n.get('t', [0, 0, 0]), r=n.get('r', [0, 0, 0, 1]), s=n.get('s', [1, 1, 1])))
open(f'{OUT}/astronaut.js', 'w').write('const ASTRONAUT=' + json.dumps(dict(points=len(P), mid=[round(x, 6) for x in mid.tolist()], r=float(r), bones=bones, bind=[[float(f'{x:.6g}') for x in m] for m in IB.tolist()], data=b64(data)), separators=(',', ':')) + ';\n')
