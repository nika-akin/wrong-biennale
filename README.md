# Pas Normales Landscapes

[Enter the piece](https://nika-akin.github.io/wrong-biennale/)

![A soft figure of light in front of a landscape with guessed heights](pred.jpg)

Nothing here is settled until someone comes close.

## Concept

These places exist. Their mountains do not. Satellite images from 1970 to 2025 (Earth Explorer) were handed to a machine learning model, which guessed a height for every point from the picture alone. The result looks like land.

The brain works in a similar way. According to predictive coding (Friston, 2010), it does not simply receive the world. It generates predictions from incomplete input, compares and corrects.

In the piece, a landscape stays a cloud of possible positions, shaped like the orbitals of an electron, until a figure comes near. Then it settles into land, and its relief presses into the body. Each shapes the other. When the figure moves on, the land goes back to being a guess.

## The study

**What does a machine take for a mountain?** Five of the landscapes show the same place at different times. We changed only the lake in one picture and asked the depth model again. Mountains came and went.

[![The same ground with different lakes, and the guessed heights](research/figures/fig3_do_water.png)](https://nika-akin.github.io/wrong-biennale/research/)

[Read the study](https://nika-akin.github.io/wrong-biennale/research/), or see the [code and data](research/).

## In the piece

The entrance is a black and white film. **Enter** leads through it into the open space, where the landscapes and the figure have their own colours and materials.

**The first space is the object of study:** one dry basin, five satellite pictures of it, and a lake. From far, the ground is what it is, a flat picture. The heights guessed on the five days float above it as points. Come close and it rises.

![The lake was moved, and a mountain grew](study.jpg)

- Take the lake and put it somewhere else. The ground answers with what the model really guessed there. It rests in one of 31 calculated places; while it travels, neighbouring answers are mixed. Heights are shown at 4 tenths of the model's scale.
- Touch one of the five pictures to lay it on the ground.

**Spaces lie inside spaces.** Every small cloud holds another one. Go close and it grows until it is the whole world, while the old one becomes a dark horizon. There are five, and the last holds the first, so there is no outermost space.
![all movements](close.jpg)

- Drag to look, click or tap to go there. Arrow keys or W A S D, wheel or two fingers also work. Space rises, Q sinks.
- The figure can be grabbed. It drifts back by itself.
- Things are soft. Where the figure leans on a landscape or an object, it gives way, sends out a slow ring and swings back. Nothing is ever damaged.
- The skull and the face of veins are made of points that run down like water, out over the red land, and gather again. They pour more when touched. Behind them stands a cave one can fly into.
- **Go out** leads to the larger space, **Entrance** back to the film.
- **Sound on** plays the whole music at the entrance, made in Pure Data. Inside there is silence until something happens.

## The network

In the deeper spaces, a second trained network (SqueezeNet 1.1, ImageNet) looks at every landscape.

| Space | Layer | What it keeps |
|---|---|---|
| 1 | | the object of study |
| 2 | conv1 | edges, 113 x 113 cells |
| 3 | fire5 | larger forms, 28 x 28 |
| 4 | fire9 | a few coarse fields, 14 x 14 |
| 5 | fire9, averaged | the inner map |

- **Sight.** Each cell shows the strength of the response (root mean square over all channels) in its true size.
- **Doubt.** The four best guesses are four possible versions of a landscape. Each point belongs to one version, as often as the network believed in that guess. The entropy of all guesses (0 to 9.97 bits) sets how far the versions lie apart. The shapes of these versions are invented; their weights and their distance are not. In the first space nothing is invented: there, the versions are the five days.
- **Inner map.** 504 overlapping pieces of the satellite pictures, described by the last layer. A diffusion process with an adaptive bandwidth (10 neighbours, alpha = 1) gives the probability of stepping from one piece to another. Its potential distances are laid out in three dimensions (PHATE, Moon et al., 2019). Flattening costs something: 49 % of the ten nearest pieces stay nearest. The figure walks on these probabilities.
- The network was trained on everyday photographs, not on satellite images. Its guesses change a lot when a picture is cut or lit differently.

That the last space leads back to the first is an image for predictive coding. This network itself only runs forward.

## What is inside

| | |
|---|---|
| `index.html`, `style.css` | the page |
| `js/main.js` | loading, sound, hands, the way in and out |
| `js/scene.js`, `js/shaders.js` | the film at the entrance |
| `src/worlds.js` | **what stands where in the five spaces** |
| `src/space.js` | the open space |
| `src/study.js` | the first space: ground, pictures, lake |
| `src/matter.js` | how things bend, and the pouring faces |
| `src/sound.js` | event sounds, distance, echo |
| `js/space.js` | the files in `src/`, bundled with three.js |
| `data/` | the points for the film |
| `data/space/` | landscapes, figure and objects with their colours |
| `sound/` | the music |
| `research/` | the study: article, code, data, results |
| `tools/` | how all this was made from the original meshes |

After a change in `src/`: `npm install`, then `npm run build`.

## How it was made

The heights of the landscapes were guessed by ZoeDepth from single satellite pictures. Other objects were made with Hunyuan3D-DIT-v2 in ComfyUI. For the film, the meshes were turned into points: 46,000 per landscape, 52,000 for the figure. For the open space, each landscape was reduced to 24,000 triangles, and its original colours and fine surface were kept as images. The figure moves with its original 21 bones, and the relief of the nearest landscape is pressed into it. three.js (MIT licence).

## Shown

XOR pavilion [Phantom Gaze](https://thewrong.org), The Wrong Biennale 2025–26. The version shown there is kept under the tag `biennale-2025`.

Veronika Batzdorfer, [batzdorfer.org](https://batzdorfer.org). Network: SqueezeNet by Iandola et al., 2016 (BSD licence). Typeface: Host Grotesk (SIL Open Font License).
