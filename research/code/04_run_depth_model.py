"""Step 4. Let the depth model look at every picture. About 45 minutes on two processor cores; can be stopped and continued.
Usage: python 04_run_depth_model.py            all runs
       python 04_run_depth_model.py --check    only: do we reproduce the original landscapes?"""
import sys, time
import numpy as np
import torch
from zoe import model
from common import *

net = model()
def look(a):
    with torch.no_grad(): return net.infer_pil(Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('u1'))).astype('f4')

if '--check' in sys.argv:
    rows = ['picture,r,median_ratio,mean_difference_percent']
    for i in DATES:
        z = np.load(DATA / 'original_depth' / f'tmp{i}.npz')['depth'].astype('f8'); k = ~np.isnan(z); d = look(read(IMAGES / f'tmp{i}.png'))
        rows.append(f'tmp{i},{np.corrcoef(d[k], z[k])[0, 1]:.4f},{np.median(d[k] / z[k]):.3f},{100 * np.mean(np.abs(d[k] - z[k]) / z[k]):.2f}'); print(rows[-1], flush=True)
    open(RESULTS / 'reproduction.csv', 'w').write('\n'.join(rows) + '\n'); sys.exit()

from interventions import *
y0, x0, n = (WINDOW[k] for k in ('y0', 'x0', 'size')); C = conditions()
jobs = [(name, k, 0) for name in C for k in range(5)] + [(f'date{i}', 0, r) for i in DATES for r in (1, 2, 3)]
P = positions(); C.update({f'position{q:02d}': None for q in range(len(P))}); jobs += [(f'position{q:02d}', k, 0) for k in (0, 1) for q in range(len(P))]
DEPTH.mkdir(exist_ok=True); start = time.time()
for q, (name, k, turn) in enumerate(jobs):
    f = DEPTH / f'{name}__{k}__{turn}.npz'
    if f.exists(): continue
    full = C[name] if C[name] is not None else put(I[6], I[8], MASK[8], move=P[int(name[-2:])])
    dy, dx, light = SHIFTS[k]; a = np.rot90(full[y0 + dy:y0 + dy + n, x0 + dx:x0 + dx + n] * light, turn).copy()
    d = np.rot90(look(a), -turn); d = d.reshape(n // 2, 2, n // 2, 2).mean((1, 3))                  # the model itself works at a lower resolution than this
    np.savez_compressed(f, depth=d.astype('f2')); print(f'{q + 1}/{len(jobs)} {name} change {k} turn {turn}  {time.time() - start:.0f} s', flush=True)
np.savez_compressed(DATA / 'depth.npz', **{f.stem: np.load(f)['depth'] for f in sorted(DEPTH.glob('*.npz'))}); print('all runs are in data/depth.npz')
