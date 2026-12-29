/* The spaces. Each entry: [what, where, how it is turned, size]. The figure's path: centre, reach, phase.
   `visit` lists what the figure leans on, in turn.
   `inner` is where the next, very small space lies. The last space holds the first one again, so there is no outermost. */
const flat = -Math.PI / 2;
export const RELIEF_ORDER = [4, 3, 8, 12, 2, 1, 10, 9, 14, 6, 15, 7, 13, 5];
export const WORLDS = [
  { start: [0, 1.5, 7.4], yaw: 0, sea: -5.4, inner: [2.7, .1, 1.6], path: [[-.5, 1.1, -1.4], [2.8, .7, 2.2], .6], visit: ['land9', 'land8', 'land13'],
    things: [['land9', [-.8, -3, -1.6], [flat + .1, .04, .35], 5.2], ['land8', [-4.6, 2.5, -8.2], [-.18, .42, .10], 3.4], ['land13', [6.4, .8, -6.4], [-.25, -.62, -.16], 3.5], ['land6', [-8.6, -.4, .4], [-.4, 1.1, .1], 3.1], ['land7', [3.6, 5.6, -3.4], [1.0, -.2, .4], 2.7], ['roots', [-6.4, 2.2, -10.2], [.9, .5, 0], 1.6]] },
  { start: [0, 1.4, 7.2], yaw: 0, sea: -5.2, inner: [-2.6, .6, 1.4], path: [[.4, 1, -1.2], [2.7, .7, 2.1], 2.2], visit: ['land3', 'land12', 'land15'],
    things: [['land12', [.8, -3, -1.6], [flat + .08, 0, -.28], 5], ['land3', [3.8, 2.3, -8.4], [-.16, -.34, .06], 3.8], ['land15', [-6.4, 1.2, -6], [-.1, .66, .16], 3.2], ['land1', [8.4, -.4, .2], [-.3, -1.15, 0], 3], ['land5', [-3, 5.8, -3], [1.05, .1, .5], 3], ['cell', [6.6, 3.6, -11], [.2, .6, 0], 1.3]] },
  { start: [0, 1.4, 7.2], yaw: 0, sea: -5.4, inner: [2.6, .9, 1.4], path: [[-.5, 1, -1.4], [2.8, .8, 2], 4], visit: ['land14', 'land4', 'land2'],
    things: [['land4', [-.4, -3, -1.6], [flat + .1, 0, .5], 5.2], ['land14', [-3.8, 2.4, -8.4], [-.16, .34, .05], 3.7], ['land2', [6.2, 1, -6.2], [-.1, -.7, .12], 3.4], ['land10', [-8.4, -.2, .2], [-.3, 1.1, 0], 3.1], ['embroidery', [-6.4, 2.8, -10.6], [0, Math.PI + .4, 0], 1.5]] },
  { start: [0, 1.6, 7.2], yaw: 0, sea: -5.6, inner: [-2.5, .3, 1.8], path: [[.3, .8, -.8], [2.4, .7, 1.8], 1], visit: ['skull', 'rivers', 'eye', 'patch', 'veil'],
    things: [['rivers', [0, -3, -1.6], [flat, 0, .3], 5.6], ['skull', [2.9, 1.7, -4.9], [.1, -.4, 0], 2], ['eye', [-5.2, 1.9, -5.8], [0, .5, 0], 2.3], ['veil', [-.4, 3.4, -10.6], [0, 0, 0], 3.8], ['patch', [7.4, .6, -.6], [0, -1.1, .1], 1.7], ['veins', [-8, 1.2, .2], [0, 1.2, 0], 1.7]] }
];
