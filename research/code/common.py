"""Paths and small helpers shared by all steps."""
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
DATA, RESULTS, FIGURES, EXTERNAL = ROOT / 'data', ROOT / 'results', ROOT / 'figures', ROOT / 'external'
IMAGES, ALIGNED, DEPTH = DATA / 'images', DATA / 'aligned', DATA / 'depth'
DATES = (8, 9, 6, 7, 13)                       # the five pictures of the same place: tmp8, tmp9, ...
NAMES = {8: 'compact lake', 9: 'spread lake', 6: 'dry', 7: 'cloud veil', 13: 'clouds'}
for p in (IMAGES, ALIGNED, RESULTS, FIGURES): p.mkdir(parents=True, exist_ok=True)
def read(path): return np.asarray(Image.open(path).convert('RGB')).astype('f4') / 255
def save(a, path): Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('u1')).save(path)
