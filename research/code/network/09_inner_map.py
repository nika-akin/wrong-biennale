"""Step 9. The inner map: pieces of all pictures, placed by a diffusion process on the network's last layer (PHATE; Moon et al., 2019)."""
import json
from land import *
from PIL import ImageDraw
SIDE, GRID, NEAR = 176, 6, 10
E, meta, pieces = [], [], []
for i in ALL:
    im, m, _ = land(i); im = np.asarray(Image.fromarray((im * 255).astype('u1')).resize((512, 512), Image.LANCZOS)) / 255.; m = np.asarray(Image.fromarray(m).resize((512, 512)))
    for a in range(GRID):
        for b in range(GRID):
            y, x = int(a * (512 - SIDE) / (GRID - 1)), int(b * (512 - SIDE) / (GRID - 1))
            if m[y:y + SIDE, x:x + SIDE].mean() < .8: continue
            q = im[y:y + SIDE, x:x + SIDE]; E.append(run(fit(q))[0]['fire9'].mean((1, 2))); meta.append((i, y, x)); pieces.append(q)
X = np.array(E); X /= np.linalg.norm(X, axis=1, keepdims=True); meta = np.array(meta); n = len(X); d2 = ((X[:, None] - X[None]) ** 2).sum(-1)
s = np.sqrt(np.sort(d2, 1)[:, NEAR]); K = np.exp(-d2 / (s[:, None] * s[None])); q = K.sum(1); K /= q[:, None] * q[None]; P = K / K.sum(1, keepdims=True)
def layout(t):
    U = -np.log(np.linalg.matrix_power(P, t) + 1e-7); D = np.sqrt(np.maximum((U ** 2).sum(1)[:, None] + (U ** 2).sum(1)[None] - 2 * U @ U.T, 0))
    J = np.eye(n) - 1 / n; w, V = np.linalg.eigh(-.5 * J @ D ** 2 @ J); o = np.argsort(-w)[:3]; Z = V[:, o] * np.sqrt(w[o])
    for _ in range(300): e = np.linalg.norm(Z[:, None] - Z[None], axis=-1); B = -np.where(e > 1e-9, D / np.maximum(e, 1e-9), 0); np.fill_diagonal(B, 0); np.fill_diagonal(B, -B.sum(1)); Z = B @ Z / n
    e = np.linalg.norm(Z[:, None] - Z[None], axis=-1); Z = Z - (Z.max(0) + Z.min(0)) / 2; return Z / np.abs(Z).max(), float(np.sqrt(((e - D) ** 2).sum() / (D ** 2).sum()))
nx = np.argsort(d2, 1)[:, 1:11]; tried = {}
for t in (1, 2, 3, 4, 6):
    Z, stress = layout(t); nz = np.argsort(np.linalg.norm(Z[:, None] - Z[None], axis=-1), 1)[:, 1:11]; tried[t] = (np.mean([len(set(a) & set(b)) / 10 for a, b in zip(nz, nx)]), stress, Z); print(f'diffusion time {t}: {100 * tried[t][0]:.0f} % of the ten nearest pieces stay near, stress {stress:.2f}', flush=True)
t = max(tried, key=lambda k: tried[k][0]); kept, stress, Z = tried[t]; five = np.argsort(d2, 1)[:, 1:6]; same = float((meta[five, 0] == meta[:, :1]).mean()); chance = float(np.mean([(meta[:, 0] == l).mean() for l in meta[:, 0]]))
out = dict(pieces=n, diffusion_time=t, neighbours_kept=round(float(kept), 3), stress=round(stress, 3), nearest_five_from_same_picture=round(same, 3), by_chance=round(chance, 3)); json.dump(out, open(RESULTS / 'inner_map.json', 'w'), indent=1); print(out)
np.savez_compressed(DATA / 'inner_map.npz', position=Z.astype('f4'), step=P.astype('f4'), piece=meta)
im = Image.new('RGB', (1800, 900), (8, 8, 8)); d = ImageDraw.Draw(im); at = (Z * [1, -1, 1] + 1) * 410 + 40
for k, b in enumerate((1, 2)):
    for i in range(n): d.line([v for j in np.argsort(-P[i])[1:4] for v in ((at[i, 0] + k * 900, at[i, b]), (at[j, 0] + k * 900, at[j, b]))], fill=(70, 70, 70))
    for i in range(n): im.paste(Image.fromarray((pieces[i] * 255).astype('u1')).resize((30, 30)), (int(at[i, 0] + k * 900 - 15), int(at[i, b] - 15)))
im.save(FIGURES / 'inner_map.png')
