"""The part of each picture that is used: the largest upright rectangle inside the scene. No frame, no filled corners."""
from squeezenet import *
from common import *
from scipy.ndimage import binary_opening, binary_erosion, label
from scipy.spatial import ConvexHull
from PIL import ImageDraw
ALL = [n for n in range(1, 16) if n != 11]
def scene(im, floor=.035):
    m = binary_opening((im.max(2) > floor) & ~(im.min(2) > .985), iterations=3); l, _ = label(m); m = l == np.bincount(l.ravel())[1:].argmax() + 1
    y, x = np.nonzero(m); p = np.stack([x, y], 1); h = p[ConvexHull(p).vertices]; q = Image.new('1', m.shape[::-1]); ImageDraw.Draw(q).polygon([tuple(map(int, v)) for v in h], fill=1)
    return binary_erosion(np.asarray(q), iterations=max(4, min(m.shape) // 55))
def rectangle(m, step=4):
    s = m[::step, ::step]; H, W = s.shape; up = np.zeros(W, int); best = (0,)
    for y in range(H):
        up = np.where(s[y], up + 1, 0)
        for x in range(W):
            h = up[x]
            for w in range(x, -1, -1):
                h = min(h, up[w])
                if h == 0: break
                area = h * (x - w + 1)
                if area > best[0]: best = (area, y - h + 1, y + 1, w, x + 1)
    return tuple(v * step for v in best[1:])
def land(i):
    im = read(IMAGES / f'tmp{i}.png'); m = scene(read(IMAGES / 'tmp1.png')) if i == 3 else scene(im)          # tmp3 is nearly black; it has the frame of tmp1
    if i == 15: im = im[45:-45]; m = np.ones(im.shape[:2], bool)                                                # a strip with stepped ends
    a, b, c, d = rectangle(m); b, d = min(b, m.shape[0]), min(d, m.shape[1]); return im[a:b, c:d], np.ones((b - a, d - c), bool), (a, c)
def fit(a, s=227): return np.asarray(Image.fromarray((a * 255).round().astype('u1')).resize((s, s), Image.LANCZOS)).astype('f4') / 255
