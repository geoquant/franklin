# Surface currents west of King William Island

**Use the Copernicus GLORYS12V1 monthly climatology, but not at 69°N, 99°W.** Both components there are missing in all 12 months. There are valid vectors inside Victoria Strait and in the narrower Alexandra Strait, not just in the adjoining seas. These are model estimates, not current-meter observations.

The Canadian Hydrographic Service places **Victoria Strait at 69°30′N, 100°W** and **Alexandra Strait at 69°N, 99°40′W**, between the Royal Geographical Society Islands and King William Island. See [DFO/CHS, ARC 403 Western Arctic, April 2026](https://waves-vagues.dfo-mpo.gc.ca/library-bibliotheque/chs-shc-ARC403-eng-202604-41327299.pdf), ch. 9 §§10–14, 37–40. The roughly 1-knot current reported in ch. 7 §124 is near the Nordenskiold Islands in Queen Maud Gulf, **not** a local velocity for either strait.

## Verified climatology, January 1993–December 2016

Top level, **0.494 m below the surface**. Speeds in **cm/s**; bearings are the direction water moves **toward**, clockwise from true north. Range = min–max of the 12 monthly mean vector magnitudes at that cell, not instantaneous extremes or mean scalar speeds. Each example is speed / bearing.

| Location (°N, °W) | Jan–Dec range | August | September | October |
|---|---:|---:|---:|---:|
| Victoria Strait (69.50, 100.00) | 0.33–6.29 | 6.29 / 90° | 4.62 / 113° | 1.37 / 148° |
| Eastern side (69.50, 99.00) | 0.68–11.66 | 11.66 / 47° | 8.71 / 59° | 5.44 / 48° |
| Southern entrance, west branch (69.00, 101.00) | 1.04–9.97 | 9.97 / 47° | 6.40 / 41° | 4.80 / 48° |
| Alexandra Strait (69.00, 99.6667) | 0.90–3.93 | 3.93 / 28° | 1.16 / 90° | 0.90 / 118° |

At 69°N between 102°W and 99°W, the only grid centres with both components in every month span 101.75–100.6667°W and 99.9167–99.5833°W. **Only five centres** cross the eastern passage. The 1/12° output spacing here is about 3.3 km east–west by 9.3 km north–south. Preserve the mask; do not interpolate across islands. Shoals, tides, wind events and flow under ice cannot be inferred reliably from these averages. This is water velocity, not ice or vessel drift, and not navigation guidance.

## Independent coverage check: HYCOM GOFS 3.1

[Public HYCOM analysis, 5 October 2022 09:00 UTC, 0 m, 69°N transect](https://tds.hycom.org/thredds/dodsC/GLBy0.08/expt_93.0/uv3z.ascii?water_u%5B11200%5D%5B0%5D%5B3725%5D%5B3237:3263%5D,water_v%5B11200%5D%5B0%5D%5B3725%5D%5B3237:3263%5D) also has missing values at 99.04°W and 98.96°W, bracketing the requested longitude. At 99.68°W it gives **(+0.008, −0.289) m/s** east/north, nearly southward; at 101.04°W **(+0.053, −0.173) m/s**, toward the SSE. [Attributes](https://tds.hycom.org/thredds/dodsC/GLBy0.08/expt_93.0/uv3z.das): mask −30000, multiply packed values by 0.001; time 199521 h since 2000-01-01. This single analysis illustrates why the climatological direction is not a prediction for any given day. It is not an observational validation.

## Reproducing the climatology

Source: E.U. Copernicus Marine Service Information, Mercator Ocean [GLOBAL_MULTIYEAR_PHY_001_030](https://doi.org/10.48670/moi-00021). [Dataset record](https://stac.marine.copernicus.eu/metadata/GLOBAL_MULTIYEAR_PHY_001_030/cmems_mod_glo_phy_my_0.083deg-climatology_P1M-m_202311/dataset.stac.json) gives the reference period in `admp_climatology_bounds`; the 2004 timestamps are month labels, not the averaging period. Anonymous HTTPS GETs worked without an account. Exact objects (shell brace expansion):

```bash
base=https://s3.waw3-1.cloudferro.com/mdl-arco-geo-026/arco/GLOBAL_MULTIYEAR_PHY_001_030/cmems_mod_glo_phy_my_0.083deg-climatology_P1M-m_202311/geoChunked.zarr
for key in .zmetadata {time,elevation,latitude,longitude}/0 {uo,vo}/0.12.{13,14}.7; do
  curl -fsS "$base/$key" -o "${key//\//_}"
done
```

Zarr v2, Blosc/LZ4. Zero-based `[time,elevation,latitude,longitude]` indices: all months, elevation 49, then `(1794,960)`, `(1794,972)`, `(1788,948)`, `(1788,964)` in table order; masked target `(1788,972)`. Exclude −32767 before multiplying packed `uo` (east) and `vo` (north) by 0.0006103701889514923 m/s. For example, Alexandra Strait in August has raw `(30,57)`. Compute `100 × hypot(u,v)` in cm/s and `degrees(atan2(u,v)) mod 360`. Display precision is for reproducibility, not model accuracy.
