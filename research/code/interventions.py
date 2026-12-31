"""Step 3. do(water): pictures in which only the lake is different."""
import json
import numpy as np
from scipy.ndimage import gaussian_filter as blur, binary_dilation
from common import *
WINDOW = json.load(open(ALIGNED / 'window.json')) if (ALIGNED / 'window.json').exists() else None
SHIFTS = [(0, 0, 1), (12, 12, 1), (-12, -12, 1), (0, 0, .95), (0, 0, 1.05)]      # tiny changes: window moved by y, x pixels; brightness
MOVED = (120, 215)
I = {i: read(ALIGNED / f'tmp{i}.png') for i in DATES}
MASK = {i: np.asarray(Image.open(ALIGNED / f'lake{i}.png')) > 0 for i in (8, 9)}

def ring(m, inner, outer): return binary_dilation(m, iterations=outer) & ~binary_dilation(m, iterations=inner)
def put(ground, source, mask, grey=False, move=(0, 0)):
    """Lay the masked part of `source` on `ground`. Its light is matched once, on the ring around its own place."""
    r = ring(mask, 6, 25); s = source * (ground[r].mean(0) / source[r].mean(0))
    if grey: s = np.repeat(s.mean(2, keepdims=True), 3, 2)
    a = np.roll(blur(mask.astype('f4'), 1.5)[..., None], move, (0, 1)); return ground * (1 - a) + np.roll(s, move, (0, 1)) * a

def conditions():
    c = {f'date{i}': I[i] for i in DATES}
    c['dry+compact'] = put(I[6], I[8], MASK[8]); c['dry+spread'] = put(I[6], I[9], MASK[9])
    c['dry+compact grey'] = put(I[6], I[8], MASK[8], True); c['dry+spread grey'] = put(I[6], I[9], MASK[9], True)
    c['dry+compact moved'] = put(I[6], I[8], MASK[8], move=MOVED)
    c['compact-water'] = put(I[8], I[6], MASK[8]); c['spread-water'] = put(I[9], I[6], MASK[9])
    return c

def positions():
    """The compact lake on a 6 x 5 grid of places, always fully inside the window."""
    y, x = np.nonzero(MASK[8]); y0, x0, n = (WINDOW[k] for k in ('y0', 'x0', 'size')); edge = 45
    ys = np.linspace(y0 + edge - y.min(), y0 + n - edge - y.max(), 5).round().astype(int); xs = np.linspace(x0 + edge - x.min(), x0 + n - edge - x.max(), 6).round().astype(int)
    return [(int(a), int(b)) for a in ys for b in xs]
