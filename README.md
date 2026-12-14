# franklin

Could the wind have carried HMS *Terror* into Terror Bay after the crews deserted the ships in April 1848?

![Illustrated chart showing the simulated tracks in Victoria Strait, with the closest approach highlighted in gold](preview.jpg)

**One track out of 1,260 got close. It vanished when we changed how often the model takes a step.** None crossed the entrance line. This tells us something about the model, not whether anyone returned to the ship. It covers one possible summer, not the ship’s entire history.

## Try it

```sh
git clone https://github.com/geoquant/franklin.git
cd franklin
python3 serve.py
```

Open **[127.0.0.1:8221](http://127.0.0.1:8221/)** in a modern browser. No build, package installation or API key needed. The viewer uses local assets. Only the optional sea-level illustration needs WebGL 2.

- **Test the near miss.** Compare the gold six-hour track with the same parameters at another step size. Rewind to June to see where they separate.
- **Rewind to 1847.** A reviewer asked whether the same rule explains the previous summer. Compare it with staying still.
- **Field notes.** Read about the Victory Point Note and Sammy Kogvik’s role in finding *Terror*. Open a paired test suggested by recorded AI critiques. No agents run in the browser.
- **Follow a track.** Click a trail or press `[` and `]` to move between trials. Drag the map, pinch or scroll to zoom, and use the clock to replay. Select **Franklin** to reset.
- **Sea level.** Orbit the illustrated ship with a drag. The wind readout follows the highlighted gold track. The ship, water, lighting and floes are illustrative, not recovered historical imagery or the ice model.

![Original WebGL illustration of a three-masted ship among floes](deck.jpg)

[Historical sources](HISTORY.md) · [Results, caveats and method](METHOD.md) · [Shoreline source and licence](COAST.md)

## Reproduce

The viewer ships with precomputed trajectories. The following commands rebuild the scientific outputs with Python 3.12. Use **`python check.py`** after installing the requirements to test the included artifacts offline without downloading the archives.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python coast.py
python drift.py
python sensitivity.py
python prior.py
python texture.py
python check.py
```

The builders use `curl` and verify checksums for about 390 MB of source files cached under `~/.local/share/franklin/sources/`. `texture.py` adds seeded illustrative shading and can use several GB of memory; it is not needed for analysis. Rendering and compression may differ by platform. The editorial notes and two screenshots are separate from the calculation.

## Credits

- NOAA-CIRES-DOE Twentieth Century Reanalysis V3, provided by NOAA PSL. [Details and citations](METHOD.md).
- GSHHG 2.3.7, Wessel and Smith, University of Hawaii / NOAA. The rasterized and shaded coastline images and their depiction in the chart preview are available under [LGPL-3.0-or-later](vendor/COPYING.LESSER) with [GPLv3](vendor/COPYING). See [COAST.md](COAST.md) for changes and corresponding source.
- [Three.js 0.180.0](https://github.com/mrdoob/three.js/tree/r180) module and core builds under the [MIT licence](vendor/THREE-LICENSE.txt).

This is a computational history experiment. It is not for navigation or locating protected archaeological sites.
