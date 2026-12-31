"""Step 1. Recover the satellite pictures from the 3D models.

The landscapes were made with ZoeDepth's "image to 3D" demo. It places one point per pixel on the ray of that pixel and
keeps the pixel's colour. So the picture, and the depth the model guessed, are still inside each model.
Usage: python 01_recover_images.py FOLDER_WITH_tmp*.glb    
"""
import json, struct, sys
import numpy as np
from scipy.ndimage import distance_transform_edt
from common import *

def load(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); start = 28 + n
    p = j['meshes'][0]['primitives'][0]['attributes']
    def get(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype({5121: 'u1', 5126: '<f4'}[a['componentType']]); k = {'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(b, t, a['count'] * k, start + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    return get(p['POSITION']).astype('f8'), get(p['COLOR_0'])[:, :3]

def pixels(v, c):
    a, b = v[:, 0] / v[:, 2], v[:, 1] / v[:, 2]                      # undo the perspective: every pixel has its own ray
    s = np.abs(np.diff(a)); s = np.median(s[s > 0])
    x, y = np.round((a - a.min()) / s).astype(int), np.round((b - b.min()) / s).astype(int)
    im, z = np.zeros((y.max() + 1, x.max() + 1, 3), 'u1'), np.full((y.max() + 1, x.max() + 1), np.nan, 'f4')
    im[y, x], z[y, x] = c, np.abs(v[:, 2])
    im, z = im[::-1, ::-1], z[::-1, ::-1]                            # depth points away from the camera, so the grid is turned by 180 degrees
    near = distance_transform_edt(np.isnan(z), return_distances=False, return_indices=True)   # the demo drops pixels at steep edges
    return im[near[0], near[1]], z

if __name__ == '__main__':
    folder = Path(sys.argv[1]); (DATA / 'original_depth').mkdir(exist_ok=True)
    for i in [n for n in range(1, 16) if n != 11]:                   # tmp11 is a copy of tmp9
        im, z = pixels(*load(folder / f'tmp{i}.glb')); Image.fromarray(im).save(IMAGES / f'tmp{i}.png')
        if i in DATES: np.savez_compressed(DATA / 'original_depth' / f'tmp{i}.npz', depth=z.astype('f2'))
        print(f'tmp{i}: {im.shape[1]} x {im.shape[0]} pixels, {np.isnan(z).mean() * 100:.1f} % filled from the neighbour')
