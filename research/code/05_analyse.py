"""Step 5. Measure the guessed relief. These measures were fixed before the results were seen.

relief    minus the guessed distance, in per cent of the median distance, without the overall tilt and bend of the whole picture
          (a quadratic surface, fitted outside the lakes)
rise      mean relief of the lake area minus mean relief of a ring around it
effect    rise with the lake minus rise without it: same ground, same tiny change, so always a pair of runs
"""
import csv, json
import numpy as np
from interventions import *
y0, x0, N = (WINDOW[k] for k in ('y0', 'x0', 'size')); n = N // 2; Y, X = np.mgrid[:n, :n] / n - .5
Q = np.stack([np.ones(n * n), X.ravel(), Y.ravel(), X.ravel() ** 2, Y.ravel() ** 2, (X * Y).ravel()], 1); LAKES = binary_dilation(MASK[8] | MASK[9], iterations=20)
ALL = np.load(DATA / 'depth.npz')
def cut(m, k=0): dy, dx, _ = SHIFTS[k]; return m[y0 + dy:y0 + dy + N:2, x0 + dx:x0 + dx + N:2]
def relief(name, k=0, turn=0, also=None):
    d = ALL[f'{name}__{k}__{turn}'].astype('f8'); h = -d / np.median(d) * 100
    o = ~cut(LAKES if also is None else LAKES | binary_dilation(also, iterations=20), k); return h - (Q @ np.linalg.lstsq(Q[o.ravel()], h[o], rcond=None)[0]).reshape(n, n)
def rise(name, m, k=0, also=None): h = relief(name, k, also=also); return h[cut(m, k)].mean() - h[cut(ring(m, 8, 30), k)].mean()
def shared(k): dy, dx, _ = SHIFTS[k]; return slice(6 - dy // 2, n - 6 - dy // 2), slice(6 - dx // 2, n - 6 - dx // 2)
def r(a, b): return float(np.corrcoef(a.ravel(), b.ravel())[0, 1])

EFFECTS = [('compact lake', 'dry+compact', 'date6', 8, (0, 0)), ('compact lake, grey', 'dry+compact grey', 'date6', 8, (0, 0)), ('compact lake, elsewhere', 'dry+compact moved', 'date6', 8, MOVED),
           ('spread lake', 'dry+spread', 'date6', 9, (0, 0)), ('spread lake, grey', 'dry+spread grey', 'date6', 9, (0, 0)),
           ('compact lake in its own picture', 'date8', 'compact-water', 8, (0, 0)), ('spread lake in its own picture', 'date9', 'spread-water', 9, (0, 0))]
if __name__ == '__main__':
    out = {}; R = lambda i, k=0: relief(f'date{i}', k)[shared(k)]
    out['agreement_same_picture'] = {f'tmp{i}': [round(r(R(i), R(i, k)), 3) for k in range(1, 5)] for i in DATES}; w = [v for q in out['agreement_same_picture'].values() for v in q]
    C = np.array([[r(R(a), R(b)) for b in DATES] for a in DATES]); o = C[np.triu_indices(5, 1)]; np.savetxt(RESULTS / 'agreement_between_dates.csv', C, fmt='%.3f', delimiter=',', header=','.join(f'tmp{i}' for i in DATES), comments='')
    out['mean_same_picture'], out['mean_between_dates'], out['range_between_dates'] = round(float(np.mean(w)), 3), round(float(o.mean()), 3), [round(float(o.min()), 3), round(float(o.max()), 3)]
    out['agreement_when_turned_90_180_270'] = {f'tmp{i}': [round(r(relief(f'date{i}'), relief(f'date{i}', 0, t)), 3) for t in (1, 2, 3)] for i in DATES}
    sd = float(np.mean([relief(f'date{i}')[~cut(LAKES)].std() for i in DATES])); out['typical_relief_sd_percent'] = round(sd, 3); rows = []
    for label, a, b, m, move in EFFECTS:
        M = np.roll(MASK[m], move, (0, 1)); also = M if any(move) else None; v = [rise(a, M, k, also) - rise(b, M, k, also) for k in range(5)]; rows += [(label, k, round(x, 3)) for k, x in enumerate(v)]; print(f'{label:34s} {np.mean(v):+6.2f} %   runs {np.round(v, 2).tolist()}')
    csv.writer(open(RESULTS / 'effects.csv', 'w')).writerows([('change', 'run', 'effect_percent')] + rows)
    rows = []
    for q, mv in enumerate(positions()):
        M = np.roll(MASK[8], mv, (0, 1)); g = I[6]; ring_ = ring(M, 8, 30); base = relief('date6', 0, also=M); yy, xx = np.nonzero(M); light = g.mean(2)
        rows.append((q, *mv, round((yy.mean() - y0) / N, 3), round((xx.mean() - x0) / N, 3), *[round(rise(f'position{q:02d}', M, k, M) - rise('date6', M, k, M), 3) for k in (0, 1)],
                     round(float(light[ring_].mean()), 4), round(float(light[ring_].std()), 4), round(float(base[cut(M)].mean()), 3), round(float(base[cut(M)].std()), 3)))
    head = ['position', 'move_y', 'move_x', 'centre_from_top', 'centre_from_left', 'effect_run0', 'effect_run1', 'ground_brightness_around', 'ground_texture_around', 'guessed_height_there_before', 'guessed_roughness_there_before']
    csv.writer(open(RESULTS / 'positions.csv', 'w')).writerows([head] + rows); P = np.array(rows, float); e = P[:, 5:7].mean(1)
    out['positions'] = dict(hills=int((e > 0).sum()), hollows=int((e < 0).sum()), mean=round(float(e.mean()), 2), lowest=round(float(e.min()), 2), highest=round(float(e.max()), 2), repeat_r=round(r(P[:, 5], P[:, 6]), 3), same_sign_in_both_runs=int((P[:, 5] * P[:, 6] > 0).sum()),
                            correlation_with={h: round(r(P[:, c], e), 2) for c, h in enumerate(head) if c in (3, 4, 7, 8, 9, 10)})
    json.dump(out, open(RESULTS / 'summary.json', 'w'), indent=1); print(json.dumps(out, indent=1))
