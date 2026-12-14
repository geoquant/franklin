# franklin

Could the wind have carried HMS *Terror* into Terror Bay after the crews deserted the ships in April 1848?

![Illustrated chart showing the simulated tracks in Victoria Strait, with the closest approach highlighted in gold](preview.jpg)

**One track out of 1,260 got close. It vanished when we changed how often the model takes a step.** None crossed the entrance line. This tells us something about the model, not whether anyone returned to the ship. It covers one possible summer, not the ship’s entire history.

## Two winters · 1848–1850

![The two-winter experiment, comparing the same trial with and without surface currents](winters.jpg)

The second experiment pairs reconstructed daily winds with **modern** monthly ice motion, ice cover and surface currents. On 20 August 1848, adding the modern water current put the modelled ship farther from the bay in every pair that had started. In most pairs it made no difference to the closest approach up to that date. Many tracks later left the map. **This is not evidence that the ship went north or was sailed.**

[Two-winter results and limitations](WINTERS.md) · [Inuit testimony](TESTIMONY.md) · [Searchers’ reports](RECORDS.md) · [Current data](CURRENTS.md)

## Try it

```sh
git clone https://github.com/geoquant/franklin.git
cd franklin
python3 serve.py
```

Open **[127.0.0.1:8221](http://127.0.0.1:8221/)** in a modern browser. No build, package installation or API key needed. The viewer uses local assets. Only the optional sea-level illustration needs WebGL 2.

- **[Two winters](http://127.0.0.1:8221/winters.html).** Compare 162 matched sets of assumptions. Switch off surface currents, hold pack ice still or freeze both winters. Select **Both winters** to follow a pair that stays within the map. Switch **Water flow** to **Ice drift** to change the arrows. Open **Witnesses** for the historical accounts.
- **Test the near miss.** Compare the gold six-hour track with the same parameters at another step size. Rewind to June to see where they separate.
- **Rewind to 1847.** A reviewer asked whether the same rule explains the previous summer. Compare it with staying still.
- **Field notes.** Read about the Victory Point Note and Sammy Kogvik’s role in finding *Terror*. Open a paired test suggested by recorded AI critiques. No agents run in the browser.
- **Follow a track.** Click a trail or press `[` and `]` to move between trials. Drag the map, pinch or scroll to zoom, and use the clock to replay. Select **Franklin** to reset.
- **Sea level.** Orbit the illustrated ship with a drag. The wind readout follows the highlighted gold track. The ship, water, lighting and floes are illustrative, not recovered historical imagery or the ice model.

![Original WebGL illustration of a three-masted ship among floes](deck.jpg)

[Historical sources](HISTORY.md) · [Results, caveats and method](METHOD.md) · [Shoreline source and licence](COAST.md)

## Reproduce

The viewer ships with precomputed trajectories. The following commands rebuild the scientific outputs with Python 3.12. Use **`python -m unittest check winter_check`** after installing the requirements to test the included artifacts offline without downloading the archives.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python coast.py
python drift.py
python sensitivity.py
python prior.py
python texture.py
python winters.py
python texture.py --winter
python -m unittest check winter_check
```

The builders use `curl` and verify checksums for about 660 MB of source files cached under `~/.local/share/franklin/sources/`. `texture.py` adds seeded illustrative shading and can use several GB of memory; it is not needed for analysis. Rendering and compression may differ by platform. The editorial notes and screenshots are separate from the calculation.

## Credits

- Generated using E.U. Copernicus Marine Service Information; [10.48670/moi-00021](https://doi.org/10.48670/moi-00021). Copernicus Marine Environment Monitoring Service, Mercator Ocean GLORYS12V1, 1993–2016 monthly means. [Licence and data details](WINTERS.md).
- NOAA-CIRES-DOE Twentieth Century Reanalysis V3, provided by NOAA PSL. [Details and citations](METHOD.md).
- GSHHG 2.3.7, Wessel and Smith, University of Hawaii / NOAA. The rasterized and shaded coastline images and their depiction in the chart previews are available under [LGPL-3.0-or-later](vendor/COPYING.LESSER) with [GPLv3](vendor/COPYING). See [COAST.md](COAST.md) for changes and corresponding source.
- [Three.js 0.180.0](https://github.com/mrdoob/three.js/tree/r180) module and core builds under the [MIT licence](vendor/THREE-LICENSE.txt).

This is a computational history experiment. It is not for navigation or locating protected archaeological sites.
