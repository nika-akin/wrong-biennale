# Pas Normales Landscapes

[Enter the piece](https://nika-akin.github.io/wrong-biennale/)

![A soft figure of light in front of an invented mountain landscape](preview.jpg)

Nothing here is settled until someone comes close.

## Concept

None of these places exist. Satellite images from 1970 to 2025 (Earth Explorer) were handed to machine learning models, which guessed their depth and invented the rest. The result looks like land.

The brain works in a similar way. According to predictive coding (Friston, 2010), it does not simply receive the world. It generates predictions from incomplete input, compares and corrects.

In the piece, a landscape stays a cloud of possible positions, shaped like the orbitals of an electron, until a figure comes near. Then it settles into land, and its relief presses into the body. Each shapes the other. When the figure moves on, the land goes back to being a guess.

## In the piece

The entrance is a black and white film. **Enter** leads through it into the open space, where the landscapes and the figure have their own colours and materials.

Spaces lie inside spaces. Every small cloud holds another one. Go close and it grows until it is the whole world, while the old one becomes a dark horizon. There are five, and the last holds the first, so there is no outermost space.

- Drag to look, click or tap to go there. Arrow keys or W A S D, wheel or two fingers also work. Space rises, Q sinks.
- The figure can be grabbed. It drifts back by itself.
- Things are soft. Where the figure leans on a landscape or an object, it gives way, sends out a slow ring and swings back. Nothing is ever damaged.
- The skull and the face of veins are made of points that run down like water, out over the red land, and gather again. They pour more when touched. Behind them stands a cave one can fly into.
- **Go out** leads to the larger space, **Entrance** back to the film.
- **Sound on** plays the whole music at the entrance, made in Pure Data. Inside there is silence until something happens: every thing has its own sound, cut from the music. Near is loud, far is faint. The echo follows the walls around the listener, and stone in between muffles it.

## The network

This part is calculated, not illustrated. A trained network (SqueezeNet 1.1, ImageNet) looked at every landscape.

| Space | Layer | What it keeps |
|---|---|---|
| 1 | conv1 | edges, 113 x 113 cells |
| 2 | fire3 | textures, 56 x 56 |
| 3 | fire5 | larger forms, 28 x 28 |
| 4 | fire9 | a few coarse fields, 14 x 14 |
| 5 | fire9, averaged | the inner map |

- **Sight.** Each cell shows the strength of the response (root mean square over all channels) in its true size.
- **Doubt.** The four best guesses are four possible versions of a landscape. Each point belongs to one version, as often as the network believed in that guess. The entropy of all guesses (0 to 9.97 bits) sets how far the versions lie apart. The shapes of the versions are invented; their weights and their distance are not.
- **Inner map.** 399 overlapping pieces, described by the last layer. A diffusion process with an adaptive bandwidth (10 neighbours, alpha = 1) gives the probability of stepping from one piece to another. Its potential distances are laid out in three dimensions (PHATE, Moon et al., 2019), with the diffusion time that keeps most neighbours. Flattening costs something: 44 % of the ten nearest pieces stay nearest. The figure walks on these probabilities.
- The network was trained on everyday photographs, not on satellite images. It is often wrong, and sometimes sure.

That the last space leads back to the first is an image for predictive coding. This network itself only runs forward.

## Run it

Open `index.html`. No installation. For the response to sound, use a local server, for example `python3 -m http.server`.

## What is inside

| | |
|---|---|
| `index.html`, `style.css` | the page |
| `js/main.js` | loading, sound, hands, the way in and out |
| `js/scene.js`, `js/shaders.js` | the film at the entrance |
| `src/worlds.js` | **what stands where in the five spaces** |
| `src/space.js` | the open space |
| `src/matter.js` | how things bend, and the pouring faces |
| `src/sound.js` | event sounds, distance, echo |
| `js/space.js` | the files in `src/`, bundled with three.js |
| `data/` | the points for the film |
| `data/space/` | landscapes, figure and objects with their colours |
| `sound/` | the music |
| `tools/` | how all this was made from the original meshes |

After a change in `src/`: `npm install`, then `npm run build`.

## How it was made

Depth from single images with ZoeDepth. Meshes with Hunyuan3D-DIT-v2 in ComfyUI. For the film, the meshes were turned into points: 46,000 per landscape, 52,000 for the figure. For the open space, each landscape was reduced to 24,000 triangles, and its original colours and fine surface were kept as images. The figure moves with its original 21 bones, and the relief of the nearest landscape is pressed into it. three.js (MIT licence).

## Shown

XOR pavilion [Phantom Gaze](https://thewrong.org/PhantomGaze), The Wrong Biennale 2025–26. The version shown there is kept under the tag `biennale-2025`.

Veronika Batzdorfer, [batzdorfer.org](https://batzdorfer.org). Network: SqueezeNet by Iandola et al., 2016 (BSD licence). Typeface: Host Grotesk (SIL Open Font License).
