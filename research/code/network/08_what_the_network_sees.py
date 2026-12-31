"""Step 8. What a network trained on everyday photographs sees in the satellite pictures, layer by layer, and how sure it is."""
import csv
from land import *
from PIL import ImageDraw, ImageFont
from skimage import data as known
LAYERS = [('conv1', 'layer 1: edges'), ('fire3', 'layer 3: texture'), ('fire5', 'layer 5: larger forms'), ('fire9', 'layer 9: coarse fields')]
def guess(p, k=4): return [(LAB[t].split(',')[0], float(p[t])) for t in np.argsort(-p)[:k]]
def bits(p): return float(-(p * np.log2(p + 1e-12)).sum())
for n in ('chelsea', 'coffee'): a = getattr(known, n)()[..., :3]; s = min(a.shape[:2]); y, x = (a.shape[0] - s) // 2, (a.shape[1] - s) // 2; print('check on a known photograph:', n, guess(run(fit(a[y:y + s, x:x + s] / 255.))[1], 2))
K, T = 190, 60; sheet = Image.new('RGB', (6 * (K + 6) + 70, len(ALL) * (K + 6) + T)); d = ImageDraw.Draw(sheet); font = ImageFont.load_default(15); rows = []
for c, h in enumerate(['satellite picture'] + [l for _, l in LAYERS] + ['what it believes to see']): d.text((c * (K + 6) + 4, 20), h, fill=(230, 230, 225), font=font)
for r, i in enumerate(ALL):
    im, m, _ = land(i); o, p = run(fit(im)); g = guess(p); y = T + r * (K + 6); sheet.paste(Image.fromarray((im * m[..., None] * 255).astype('u1')).resize((K, K)), (0, y))
    for c, (l, _) in enumerate(LAYERS):
        e = np.sqrt((o[l] ** 2).mean(0)); lo, hi = np.percentile(e, [2, 99.5]); sheet.paste(Image.fromarray((((e - lo) / (hi - lo)).clip(0, 1) * 255).astype('u1')).resize((K, K), Image.NEAREST).convert('RGB'), ((c + 1) * (K + 6), y))
    d.text((5 * (K + 6) + 6, y + 30), '\n'.join(f'{100 * q:4.1f} %  {w}' for w, q in g) + f'\n\nuncertainty {bits(p):.1f} bits', fill=(230, 230, 225), font=font)
    rows.append([f'tmp{i}', round(bits(p), 2)] + [v for w, q in g for v in (w, round(q, 3))]); print(rows[-1], flush=True)
sheet.save(FIGURES / 'what_the_network_sees.png'); csv.writer(open(RESULTS / 'network_guesses.csv', 'w')).writerows([['picture', 'uncertainty_bits', 'guess1', 'p1', 'guess2', 'p2', 'guess3', 'p3', 'guess4', 'p4']] + rows)
