# Two winters in the ice

**The modern current field moves this model away from the bay.** This is a sensitivity test, not evidence that an 1848 ship went north. The initial settings below preceded the runs. We changed the geographic window after the first stop at its boundary. We chose the day-120 comparison and the winter illustration after seeing the results.

## Question and initial design

Can any of these passive rules approach the broad mouth of Terror Bay if we allow more than one season? What changes if water currents are omitted, if dense ice is stationary, or if all motion stops every November–May? Count fixes within 10 km and northbound crossings of the same line as [the summer test](METHOD.md), plus the minimum distance. Compare six-hour steps with three hours. This is not a preregistration or a forecast.

- Model 22 April 1848 through 1 October 1850 00:00 UTC. Two complete winters, **not** an inferred date of loss. Hold at the inferred origin until 22 April, 21 July or 1 September **1848**. Use all three previous bearings, and stop permanently or wait on actual land contact. These parameters are hypothetical.
- At each step, use the closest 1/12° grid centre in longitude and latitude. Enter pack mode at ice area fractions of 50%, 75% or 90%. There is no memory or breakup mechanics. In pack mode take the modelled **ice** velocity directly, without adding currents or wind again. Otherwise take surface **water** velocity plus 0%, 1% or 2% of local reconstructed wind speed downwind. This is an assumed leeway, not a coefficient estimated for the ship. It is not the old transfer of wind to ice.
- Cross these 162 settings with four rules: full, no water current, immobile pack, and immobile November through May. Apply an alternative to just one term; disabling water current does not remove ocean influence from the precomputed ice vectors. The reference comparison uses NNW, 22 April, 75%, 1%, wait. No settings selected for proximity to the bay.
- Test proposed straight segments for land against GSHHG. If the destination lacks joint support across all five fields and months, reject the move and retry next step, regardless of shore rule. Count these blocks separately. This artificial barrier may keep ships offshore. No interpolation through a missing cell, no replacement with a measured zero. Do not infer continuous marine coverage between endpoints. The first build aborted on escape. We then recorded the first attempted escape and stopped that particular run. We never treat later padded positions as observations. Dates and positions between saved fixes are for display only.

## What happened by 20 August 1848?

In the first six-hour screen, **87/162** full-rule tracks attempted to leave the old window (108°–92° W, 65°–73° N). We extended it north and east to **108°–78° W, 65°–79° N**, leaving all settings fixed. Even then many exited eastward. To compare equal durations we looked at day 120, before any exit (first exit after day 129). The selected date is **not** a date from testimony.

Each row in the table compares the same 108 pairs released in April or July. The other 54 are still stationary. The only change is whether surface water velocity is added below the ice threshold. Values are differences in distance from the broad bay reference: positive means farther away with the current. These are not 108 independent observations. There are only 55 distinct six-hour endpoint distance pairs to the published precision.

| Step | Farther with current | Smallest increase | Median increase | Largest increase |
|---|---:|---:|---:|---:|
| 6 h | 108/108 | 31.7 km | 188.3 km | 655.0 km |
| 3 h | 108/108 | 31.7 km | 203.4 km | 656.5 km |

The sign also holds on each daily display fix from days 102 through 129 at six-hour integration. **Closest approach at any time through day 120** tells a different story: 84 pairs tie at the reported precision, 24 are farther with the current, none closer, at either step. Do not interpret a difference in endpoint distance as a distance travelled or evidence for piloting.

The opening pair (trial 64) is 461.1 versus 193.5 km from the reference on day 120. On 1 August, the gold trajectory enters water mode where the August mean water velocity is about 4.5 cm/s west and 9.2 cm/s north. Switching modes on a calendar boundary can cause abrupt changes. An independent AI-assisted recalculation from the source chunks and daily winds reproduced the early paired endpoints and minima to reporting precision. Replacing idealized 1/12° centres with the literal stored coordinates changed two three-hour endpoints by less than 185 m, not the sign. Neither check validates the historical ocean.

## Two-winter outcome

| Rule (162 per row) | Minimum km, 6 h / 3 h | Left domain, 6 h / 3 h |
|---|---:|---:|
| Full | 83.39 / 83.37 | 77 / 42 |
| No open-water current | 33.04 / 24.10 | 16 / 0 |
| Immobile pack | 83.41 / 83.37 | 82 / 42 |
| Frozen November–May | 83.41 / 83.37 | 88 / 44 |

No accepted fix before exit or the end came within 10 km. No accepted segment crossed the gate northbound. **Subsequent paths of exited tracks are unknown**, not additional failures. The exit counts change sharply with step size. The changing number of shore retries, coarse monthly velocities and nearest-cell transitions limit any claim about particular routes. A mask block is not a coast observation. In the full six-hour run 19 tracks encountered missing data at least once and 94 encountered land; these categories overlap.

The viewer’s **Both winters** example (trial 140, selected after the run) stays inside the map and moves a net 20.66 km and 57.13 km respectively from November 1 to June 1. It has 178 missing-cell blocks and 1,812 shore blocks, not an unobstructed passage. Other tracks behave differently; do not generalize from it. [Hobson and McClintock](RECORDS.md) describe both the possibility of movement while beset and physical reasons movement might stop. The [recorded Inuit accounts](TESTIMONY.md) do not tell us which of these rules a specific ship followed.

## Reading and reproducing the replay

`winters.py` uses the original WGS84 forward step, wind interpolation and mouth reference. `data/winters.json` contains metrics in km, `exit`, `approach` and `cross` as one-based step numbers or −1 if not seen, and `release` as a day offset. The viewer reads the six-hour run sampled daily. `data/winter-tracks.bin` stores signed little-endian 16-bit east/north pairs at 50 m per unit, same display projection as the [summer study](METHOD.md), ordered by trial then day. Daily display chords are not the tested segments. After exit the viewer caps the line at the last whole day in bounds. Live distance labels are approximate spherical distances except day 120 (computed WGS84). `data/season.bin` stores month × latitude × longitude × (cover, ice east, ice north, water east, water north), 12 × 169 × 361 × 5, signed little-endian 16-bit values scaled by 10,000 with −32768 for missing. Cells missing any component in any month are excluded for all months. Arrows show the chosen background field, not ship headings or speeds to scale. The floes are an illustration whose density responds to monthly cover. The April–May 1848 partial winter is included in `winterKm` (path length), but not in the two full `winterNet` displacements. The archive notes summarize four research tasks plus an independent numerical audit. No witness is attributed a model choice, and no live research runs in the viewer.

## Data and limits

Generated using E.U. Copernicus Marine Service Information; [10.48670/moi-00021](https://doi.org/10.48670/moi-00021). Originator: Copernicus Marine Environment Monitoring Service. [Licence](https://marine.copernicus.eu/user-corner/service-commitments-and-licence). Mercator Ocean GLORYS12V1 `cmems_mod_glo_phy_my_0.083deg-climatology_P1M-m_202311`. Verified time bounds January 1993–December 2016; 2004 labels are not the study period. `uo`, `vo` at 0.494 m below surface, `usi`, `vsi` in m/s; `siconc` a fraction. Monthly mean fields repeat every year. See [current coverage and contrary evidence](CURRENTS.md). The documented time-chunked source in `marine.py` and the independent geographic-chunk check in that note are two layouts of the same product. [NOAA-CIRES-DOE 20CRv3 daily winds](METHOD.md) vary by day and year, and are not observations aboard the ships.

This mixes **modern** seasonal ocean and sea-ice patterns with **historical** wind estimates. They are not a dynamically consistent reconstruction. Climate change, short-lived storms, tides, ice pressure, shoals and grounded ice could radically change the answer. Monthly ice cover does not measure navigability. Read the [searchers’ reports](RECORDS.md) and [Inuit testimony](TESTIMONY.md); neither is a labelled series of ship positions. The accounts inform questions, not numerical weights. A ship carrying people need not be steered.
