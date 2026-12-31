"""Step 2. Lay the five pictures of the same place exactly over each other, and find the lake."""
import json
import numpy as np
from scipy.ndimage import gaussian_filter as blur, map_coordinates, distance_transform_edt, binary_opening, binary_fill_holes, binary_dilation, label
from scipy.signal import fftconvolve
from common import *

def fine(im):                                                        # local structure only, independent of light
    a = blur(im.mean(2), 1.2); a = a - blur(a, 10); return a / (np.sqrt(blur(a ** 2, 20)) + 1e-3)

def match(a, b, y, x, w=60, r=80):                                   # where in a is the patch of b around (y, x)?
    if min(y, x) - w - r < 0 or y + w + r > a.shape[0] or x + w + r > a.shape[1]: return None
    A, t = a[y - w - r:y + w + r, x - w - r:x + w + r], b[y - w:y + w, x - w:x + w]; t = t - t.mean()
    q = fftconvolve(A, t[::-1, ::-1], 'valid') / np.sqrt(np.maximum(fftconvolve(A ** 2, np.ones_like(t), 'valid') * (t ** 2).sum(), 1e-9))
    k = np.unravel_index(q.argmax(), q.shape); return q[k], k[0] - r, k[1] - r

def lake(im, y0, x0, size):                                          # largest bluish body in the middle band of the window
    m = binary_opening(im[..., 2] - im[..., 0] > .045); band = np.zeros(m.shape, bool); band[y0 + 140:y0 + 460, x0:x0 + size] = True; m &= band
    l, _ = label(binary_dilation(m, iterations=3)); return binary_dilation(m & (l == np.bincount(l.ravel())[1:].argmax() + 1), iterations=2)

if __name__ == '__main__':
    pics = {i: read(IMAGES / f'tmp{i}.png') for i in DATES}; ref = DATES[0]; H, W = pics[ref].shape[:2]; F = {i: fine(p) for i, p in pics.items()}
    out, report = {ref: pics[ref]}, {}; Y, X = np.mgrid[:H, :W]
    for i in DATES[1:]:
        P = [(y, x, y + m[1], x + m[2]) for y in range(150, H - 150, 38) for x in range(150, W - 150, 38) if (m := match(F[i], F[ref], y, x)) and m[0] > .2]
        P = np.array(P, float); A = np.c_[P[:, :2], np.ones(len(P))]; rng = np.random.default_rng(0); keep = np.zeros(len(P), bool)
        for _ in range(4000):                                        # RANSAC: keep the matches that agree on one movement
            s = rng.choice(len(P), 3, replace=False)
            if abs(np.linalg.det(A[s])) < 2e3: continue
            ok = np.linalg.norm(A @ np.linalg.solve(A[s], P[s, 2:]) - P[:, 2:], axis=1) < 2.5
            if ok.sum() > keep.sum(): keep = ok
        M = np.linalg.lstsq(A[keep], P[keep, 2:], rcond=None)[0]; err = np.median(np.linalg.norm(A[keep] @ M - P[keep, 2:], axis=1))
        q = (np.stack([Y.ravel(), X.ravel(), np.ones(H * W)], 1) @ M).T
        out[i] = np.stack([map_coordinates(pics[i][..., k], q, order=1) for k in range(3)], -1).reshape(H, W, 3)
        report[f'tmp{i}'] = dict(matches=len(P), agreeing=int(keep.sum()), error_px=round(float(err), 2)); print(f'tmp{i}', report[f'tmp{i}'])
    inside = distance_transform_edt(binary_fill_holes(np.all([binary_fill_holes(binary_opening(o.min(2) > .05, iterations=3)) for o in out.values()], 0)))
    size = 600; y0, x0 = max(((y, x) for y in range(0, H - size, 10) for x in range(0, W - size, 10)), key=lambda p: min(inside[p[0] + a, p[1] + b] for a in (0, size) for b in (0, size)))
    for i, o in out.items(): save(o, ALIGNED / f'tmp{i}.png')
    for i in (8, 9): Image.fromarray(lake(read(ALIGNED / f'tmp{i}.png'), y0, x0, size)).save(ALIGNED / f'lake{i}.png')
    json.dump(dict(y0=y0, x0=x0, size=size, alignment=report), open(ALIGNED / 'window.json', 'w'), indent=1); print('window without any border:', y0, x0, size)
