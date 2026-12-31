"""Step 6. The figures. Black, white and grey; filled marks mean up, open marks mean down."""
import csv, importlib, json, tempfile, textwrap
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.patches import Circle, FancyArrowPatch
from fontTools.ttLib import TTFont
from interventions import *
A = importlib.import_module('05_analyse'); relief, cut = A.relief, A.cut
f = TTFont(FIGURES / 'font/host-grotesk-latin-400-normal.woff2'); f.flavor = None; t = tempfile.mktemp('.ttf'); f.save(t); font_manager.fontManager.addfont(t)
INK, SOFT, LINE = '#111111', '#6b6a66', '#cfcec9'
plt.rcParams.update({'font.family': font_manager.FontProperties(fname=t).get_name(), 'font.size': 10, 'text.color': INK, 'axes.edgecolor': LINE, 'axes.labelcolor': SOFT, 'xtick.color': SOFT, 'ytick.color': INK, 'axes.linewidth': .8, 'figure.facecolor': 'white', 'svg.fonttype': 'path', 'axes.unicode_minus': False})
S = json.load(open(RESULTS / 'summary.json')); sd = S['typical_relief_sd_percent']; n = N = WINDOW['size']; y0, x0 = WINDOW['y0'], WINDOW['x0']; C = conditions()
def finish(fig, name):
    fig.savefig(FIGURES / f'{name}.png', dpi=200, bbox_inches='tight', pad_inches=.12); plt.close(fig); print(name)
def picture(ax, im, vmin=None, vmax=None):
    ax.imshow(im, cmap='gray', vmin=vmin, vmax=vmax, interpolation='lanczos'); ax.set_xticks([]); ax.set_yticks([]); [s.set_visible(False) for s in ax.spines.values()]
view = lambda im: np.clip(im[y0:y0 + N, x0:x0 + N], 0, 1); LIM = 3.2 * sd

fig, ax = plt.subplots(1, 5, figsize=(11, 2.5), gridspec_kw=dict(wspace=.04))
for a, i in zip(ax, DATES): picture(a, view(I[i])); a.set_title(NAMES[i].capitalize(), loc='left', fontsize=10, pad=6)
finish(fig, 'fig1_the_place')

fig, ax = plt.subplots(1, 2, figsize=(9.6, 2.9), gridspec_kw=dict(wspace=.12)); place = dict(season=(0, 1), water=(1.25, 1), light=(1.25, .1), land=(1.25, 1.9), picture=(2.5, 1), guess=(3.75, 1))
word = dict(season='season', water='water', light='light, clouds', land='true land', picture='picture', guess='guessed\nheight')
for a, done in zip(ax, (False, True)):
    for u, v in [('season', 'water'), ('land', 'water'), ('season', 'light'), ('land', 'picture'), ('water', 'picture'), ('light', 'picture'), ('picture', 'guess')]:
        if done and v == 'water': continue
        a.add_patch(FancyArrowPatch(place[u], place[v], arrowstyle='-|>', mutation_scale=10, shrinkA=9, shrinkB=9, lw=1.6 if done and u in ('water', 'picture') else .9, color=INK if (not done or u in ('water', 'picture')) else '#a3a29d'))
    for k, (x, y) in place.items():
        a.add_patch(Circle((x, y), .075, fc=INK if k in ('picture', 'guess') or (done and k == 'water') else 'white', ec=INK, lw=1, zorder=3)); dx, dy, ha = dict(light=(0, -.17, 'center'), water=(0, .17, 'center') if done else (-.1, .15, 'right'), picture=(.1, -.15, 'left')).get(k, (0, .17, 'center')); a.text(x + dx, y + dy, 'do(water)' if done and k == 'water' else word[k], ha=ha, va='top' if dy < 0 else 'bottom', fontsize=10)
    a.set_xlim(-.45, 4.2); a.set_ylim(-.3, 2.35); a.set_aspect('equal'); a.axis('off'); a.set_title('What we do: only the water is set by hand' if done else 'What happens: water never changes alone', loc='left', fontsize=10, color=SOFT)
finish(fig, 'fig2_why_counterfactual')

show = [('date6', 'Dry ground'), ('dry+compact', 'do(compact lake)'), ('dry+compact moved', 'do(lake elsewhere)'), ('dry+spread', 'do(spread lake)'), ('dry+spread grey', 'do(spread lake, grey)')]
fig, ax = plt.subplots(2, 5, figsize=(11, 4.55), gridspec_kw=dict(wspace=.04, hspace=.05))
for q, (k, l) in enumerate(show):
    picture(ax[0, q], view(C[k])); ax[0, q].set_title(l, loc='left', fontsize=10, pad=6); m = np.roll(MASK[8], MOVED, (0, 1)) if 'moved' in k else None; picture(ax[1, q], relief(k, also=m), -LIM, LIM)
ax[0, 0].set_ylabel('picture', color=SOFT); ax[1, 0].set_ylabel('guessed height', color=SOFT); finish(fig, 'fig3_do_water')

E = {}; [E.setdefault(r['change'], []).append(float(r['effect_percent'])) for r in csv.DictReader(open(RESULTS / 'effects.csv'))]; L = list(E)
fig, ax = plt.subplots(figsize=(8.4, 3.5)); ax.axvspan(-sd, sd, color='#f1f0ec', lw=0); ax.axvline(0, color=INK, lw=.8)
for q, l in enumerate(L):
    v = np.array(E[l]); y = -q; ax.plot([v.min(), v.max()], [y, y], color=LINE, lw=1, zorder=1); ax.scatter(v, [y] * 5, s=26, fc='white', ec=INK, lw=.8, zorder=2); ax.scatter([v.mean()], [y], s=62, fc=INK, ec='white', lw=1.2, zorder=3); ax.annotate(f'{v.mean():+.1f}', (max(v.max(), v.mean()), y), xytext=(9, 0), textcoords='offset points', va='center', fontsize=9.5)
ax.set_yticks([-q for q in range(len(L))], [l.capitalize() for l in L]); ax.tick_params(length=0); [ax.spines[s].set_visible(False) for s in ('top', 'right', 'left')]; ax.set_xlabel('effect on the guessed height of the lake area, in % of distance      hollow < 0 < hill'); ax.margins(x=.07); finish(fig, 'fig4_effects')

M = np.loadtxt(RESULTS / 'agreement_between_dates.csv', delimiter=',', skiprows=1); same = [np.mean(S['agreement_same_picture'][f'tmp{i}']) for i in DATES]
fig, ax = plt.subplots(figsize=(5, 4.2)); D = M.copy(); np.fill_diagonal(D, same); ax.imshow(np.clip(D, 0, 1), cmap='Greys', vmin=0, vmax=1.15)
for a in range(5):
    for b in range(5): ax.text(b, a, f'{D[a, b]:.2f}', ha='center', va='center', color='white' if D[a, b] > .6 else INK)
ax.set_xticks(range(5), [NAMES[i].replace(' ', '\n') for i in DATES]); ax.set_yticks(range(5), [NAMES[i].capitalize() for i in DATES]); ax.xaxis.tick_top(); ax.tick_params(length=0, labelcolor=INK); [s.set_visible(False) for s in ax.spines.values()]
ax.set_xticks(np.arange(-.5, 5), minor=True); ax.set_yticks(np.arange(-.5, 5), minor=True); ax.grid(which='minor', color='white', lw=2); ax.tick_params(which='minor', length=0); finish(fig, 'fig5_agreement')

P = [{k: float(v) for k, v in r.items()} for r in csv.DictReader(open(RESULTS / 'positions.csv'))]; e = np.array([(p['effect_run0'] + p['effect_run1']) / 2 for p in P]); cor = S['positions']['correlation_with']; key = max(cor, key=lambda k: abs(cor[k]))
fig, ax = plt.subplots(1, 2, figsize=(9.6, 4.1), gridspec_kw=dict(wspace=.28, width_ratios=[1, 1.15])); g = view(I[6]).mean(2); picture(ax[0], .62 + .38 * g / g.max(), 0, 1)
for p, v in zip(P, e): ax[0].add_patch(Circle((p['centre_from_left'] * N, p['centre_from_top'] * N), 33 * np.sqrt(abs(v) / np.abs(e).max()) + 2, fc=INK if v > 0 else 'white', ec=INK, lw=1))
ax[0].set_title('The compact lake, laid in 30 places', loc='left', fontsize=10, pad=6); x = np.array([p[key] for p in P])
ax[1].axhline(0, color=INK, lw=.8); ax[1].vlines(x, [p['effect_run0'] for p in P], [p['effect_run1'] for p in P], color=LINE, lw=1); ax[1].scatter(x, e, s=42, fc=[INK if v > 0 else 'white' for v in e], ec=INK, lw=.9, zorder=3)
[ax[1].spines[s].set_visible(False) for s in ('top', 'right', 'bottom')]; ax[1].tick_params(length=0, labelcolor=SOFT); ax[1].set_xlabel(key.replace('_', ' ')); ax[1].set_title(f'Effect in %, both runs (r = {cor[key]:.2f})', loc='left', fontsize=10, pad=6); finish(fig, 'fig6_places')
