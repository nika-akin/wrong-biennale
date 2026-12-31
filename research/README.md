# What does a machine take for a mountain?

A small counterfactual study inside Pas Normales Landscapes. [Read it as an article](https://nika-akin.github.io/wrong-biennale/research/)

![The same ground with different lakes, and the heights a depth model guesses](figures/fig3_do_water.png)

The landscapes are real satellite pictures. A depth model, ZoeDepth, guessed their heights. We changed only the lake in one picture and asked again.

| Change on the same dry ground | Guessed height of the lake area |
|---|---|
| spread lake | +8.4 % |
| spread lake, grey | +1.7 % |
| compact lake | -1.3 % (a hollow in 4 of 5 runs) |
| compact lake, grey | +8.4 % |
| compact lake in 30 other places | +12.7 % on average, a hill in 24 |

In per cent of the model's distance, compared with a ring around the lake. The guessed relief elsewhere varies by about 2.4 %.

## Run it

Everything needed to check the analysis and redraw the figures is in this folder. This takes about a minute:

```sh
pip install -r requirements.txt
cd code
python 05_analyse.py
python 06_figures.py
```

To run the models again (about 1.5 GB to download, about 45 minutes on two processor cores), do this first:

```sh
sh get_models.sh
cd code
python 04_run_depth_model.py --check    # do we get the original landscapes back?
python 04_run_depth_model.py
```

## Steps

| Script in `code/` | What it does |
|---|---|
| `01_recover_images.py` | gets the satellite pictures back out of the 3D models `tmp1.glb` to `tmp15.glb` (in the first version of this repository) |
| `02_align_dates.py` | lays the five dates over each other and finds the lakes |
| `interventions.py` | step 3: makes the counterfactual pictures |
| `04_run_depth_model.py` | lets ZoeDepth look at 135 pictures |
| `05_analyse.py` | measures the relief |
| `06_figures.py` | draws the figures |
| `network/08_what_the_network_sees.py` | layers and guesses of SqueezeNet, used in the artwork |
| `network/09_inner_map.py` | the inner map: a diffusion process on 504 pieces |

`data/` holds the recovered pictures, the aligned dates, the lake masks and all 135 guessed distance maps (`depth.npz`, at half size). `results/` holds all numbers.

## Good to know

- The guesses of SqueezeNet ("alp", "stingray") change a lot when a picture is cut or lit differently. Read them as a portrait of the network, not as a finding.
- In the artwork, the network looks at the landscapes from the front, with the edges of each picture. Here it looks at a rectangle from inside each picture. So single guesses can differ.
- The place is probably Hamun-e Jaz Murian, Iran. Name and dates still have to be confirmed.

Satellite pictures: Earth Explorer, courtesy of the U.S. Geological Survey. ZoeDepth and MiDaS: MIT licence. SqueezeNet: BSD licence. Code, analysis and a first draft of the text were made with the help of Claude (Anthropic).
