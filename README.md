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

Spaces lie inside spaces. Every small cloud holds another one. Go close and it grows until it is the whole world, while the old one becomes a dark horizon. There are four, and the last holds the first, so there is no outermost space.

- Drag to look, click or tap to go there. Arrow keys or W A S D, wheel or two fingers also work. Space rises, Q sinks.
- The figure can be grabbed. It drifts back by itself.
- Things are soft. Where the figure leans on a landscape or an object, it gives way, sends out a slow ring and swings back. Nothing is ever damaged.
- The skull and the face of veins are made of points that run down like water, out over the red land, and gather again. They pour more when touched. Behind them stands a cave one can fly into.
- **Go out** leads to the larger space, **Entrance** back to the film.
- **Sound on** plays the whole music at the entrance, made in Pure Data. Inside there is silence until something happens: every thing has its own sound, cut from the music. Near is loud, far is faint. The echo follows the walls around the listener, and stone in between muffles it.

## Run it

Open `index.html`. No installation. For the response to sound, use a local server, for example `python3 -m http.server`.

## What is inside

| | |
|---|---|
| `index.html`, `style.css` | the page |
| `js/main.js` | loading, sound, hands, the way in and out |
| `js/scene.js`, `js/shaders.js` | the film at the entrance |
| `src/worlds.js` | **what stands where in the four spaces** |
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

Veronika Batzdorfer, [batzdorfer.org](https://batzdorfer.org). Typeface: Host Grotesk (SIL Open Font License).
