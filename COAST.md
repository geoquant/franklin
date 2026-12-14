# King William Island region: ocean/land screening mask

`coast.geojson` is a WGS 84 FeatureCollection of 2,006 Polygon features (25,336 coordinates), **longitude, latitude** in degrees. The closed clip box is `[-108, 65, -92, 73]`. Only use it inside that box; outside is unknown, not sea. The cut edges are artificial. This is GSHHG **high**, not full, resolution. Its ocean shoreline is already generalized. No further simplification, buffering or reprojection was applied.

## Use and checks

For coarse screening, test the complete candidate line against the polygons with `intersects` (touch counts), not just its endpoints. Check coverage first. In Shapely 2, for a line already expressed as lon/lat segments:

```python
from pathlib import Path
import shapely as s
land = s.from_geojson((Path.home()/'.local/share/franklin/sources/coast.geojson').read_text())
s.prepare(land)
if not s.box(-108, 65, -92, 73).covers(line):
    raise ValueError('outside mask coverage')
hit = land.intersects(line)
```

Shapely uses straight segments in the supplied coordinates, not geodesics. Densify long geodesic tracks before testing; use an appropriate projection for metric distances. GSHHG level 1 treats all inland waters as land for this marine screen. Older WVS shoreline data can be displaced; narrow channels, small islands, rocks and shoreline details may be absent or distorted. This is neither a historical reconstruction nor a navigational chart. A clear intersection test does not establish safe passage, water depth or ice conditions.

The output rereads as valid, non-overlapping polygon parts forming a valid MultiPolygon with the expected bounds. King William Island is an unclipped polygon with 1,081 exterior coordinates, spanning roughly 99.54–95.16°W and 68.45–69.90°N. The builder checks land on the island, open water in Victoria Strait and a clear central span with land on both flanks at the bay entrance.

**Terror Bay:** name cross-checked against [Natural Resources Canada, Canadian Geographical Names Database, OAQIM](https://geogratis.gc.ca/services/geoname/en/geonames/OAQIM). The mask retains a south-opening inlet. An approximate broad mouth transect at **68.84°N** runs from about **99.15°W to 98.82°W** (~13 km). This is a descriptive cross-section of the generalized coast, not an official boundary or a point target. North-up sample of the mask, from 99.30°W to 98.66°W, spacing 0.02° in each axis (not to scale): `#` land, `.` ocean.

```text
69.00 #################################
68.98 #################################
68.96 ###############..################
68.94 ######.#########........#########
68.92 ########...#.###..........#######
68.90 #############...........##.######
68.88 ..############..........#########
68.86 ....######...#.........##########
68.84 ......##................#########
68.82 .........................#.######
68.80 ..........................#...###
68.78 ..............................###
68.76 ...............................##
```

## Wider winter chart

The two-winter screen uses the same source and polygon clipping function with bounds `[-108, 65, -78, 79]`. The summer GeoJSON and hash below are unchanged. `python winters.py` rasterizes the wider coast to a local `data/winter-land.png`; `python texture.py --winter` builds `data/north.webp`. That shaded coastline and its depiction in `winters.jpg` are distributed on the same LGPL terms below. Ocean fields and the experiment have [separate provenance](WINTERS.md).

## Reproduction and attribution

Run `python coast.py` from this directory. The source archive and intermediate `coast.geojson` stay in `~/.local/share/franklin/sources/`. `data/land.png` is a rasterization of the clipped polygons, and `data/strait.webp` adds illustrative surface shading. Both images are distributed under the same LGPL-3.0-or-later terms; see `vendor/COPYING.LESSER` and `vendor/COPYING`. Rebuild with `coast.py`, `drift.py` and `texture.py`. Tested with Python 3.12.12, pyshp 3.1.14, Shapely 2.2.0 / GEOS 3.14.1. The script uses the cached archive or downloads it with curl if absent, verifies SHA-256, selects `GSHHS_shp/h/GSHHS_h_L1.shp`, clips to the box, splits multipart outputs and orients exteriors counterclockwise. Repeated builds here were byte-identical; GEOS versions may change ordering or last digits.

- [GSHHG 2.3.7, June 15, 2017, University of Hawaii / NOAA](https://www.soest.hawaii.edu/pwessel/gshhg/). Direct source: https://www.soest.hawaii.edu/pwessel/gshhg/gshhg-shp-2.3.7.zip (149,157,845 bytes).
- Archive SHA-256: `8dbbe7e071e77e9e75f2d639239099ebca8d5c16d6a07df8169729d49f15cf41`.
- `coast.geojson` SHA-256: `f35ed50d6cc35b9ad32f4418fb1c882bdc43075616f87d460b93fcd0a687ba57`.
- P. Wessel and W. H. F. Smith (1996), “A global, self-consistent, hierarchical, high-resolution shoreline database,” J. Geophys. Res. 101(B4), 8741–8743, https://doi.org/10.1029/96JB00104.
- Source and clipped data: [LGPL-3.0-or-later](https://www.gnu.org/licenses/lgpl-3.0.html). See the archive's `COPYING.LESSERv3`, [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html) and upstream `LICENSE.TXT`, reproduced below.

```text
$LastChangedDate: 2013-11-24 09:26:07 -1000 (Sun, 24 Nov 2013) $
$Revision: 594 $

As of GSHHG 2.2.2, GSHHG is distributed under the GNU Lesser General Public
License (LGPL) version 3 or later. Copies of the The GNU General Public
License (GPL) and the GNU Lesser General Public License (LGPL) are
distributed along with the sources. Refer to the files COPYINGv3 and
COPYING.LESSERv3.

Permission to use, copy, modify, and distribute (with no more than a
reasonable redistribution fee) this data and its documentation for
any purpose is hereby granted, provided that the above copyright notice
appear in all copies, that both that copyright notice and this
permission notice appear in supporting documentation, and that the name
of GSHHG not be used in advertising or publicity pertaining to
distribution of the software without specific, written prior permission.
 The GSHHG package may be included in a bundled distribution of software
for which a fee may be charged. The University of Hawaii (UH) and the
National Oceanic and Atmospheric Administration (NOAA) make no
representations about the suitability of this software for any purpose.
It is provided "as is" without expressed or implied warranty.  It is
provided with no support and without obligation on the part of UH or
NOAA, to assist in its use, correction, modification, or enhancement.
```
