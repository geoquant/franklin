# Could the wind have carried Terror there?

**Result: the one close approach did not survive a change in step size.** This is a finding about the model. The baseline design below was written before calculating the outcomes; the step-size sweep, later-release subgroup and prior-season comparison were added after inspecting them. No external preregistration.

## Baseline design

Test a narrow question: under an intentionally simple wind-to-ice transfer rule, does a passive particle approach the mouth of Terror Bay during one hypothetical season? Not a search for a wreck, a historical route prediction, an ocean model or a test of who was aboard.

- **Start:** the landing in the 1848 annotation, offset 15 nautical miles on bearings 326.25°, 337.5° (nominal NNW), 348.75° true on WGS84. This half-compass-point perturbation is a sensitivity choice, not an error estimate. See [the historical record](HISTORY.md).
- **Time:** stationary until a hypothetical release, every seven days starting 1 June through 31 August 1848. Integrate through September. No evidence here dates a breakup. No winter transport, other years or later piloting are covered.
- **Wind:** daily mean 10 m zonal and meridional components from the NOAA-CIRES-DOE Twentieth Century Reanalysis v3 ensemble mean, bilinear in latitude/longitude. Step every six hours using local winds and WGS84 geodesic displacement. Apply 0.5, 1, 1.5, 2 or 2.5% of wind speed at 0°, 20° or 40° clockwise from downwind. Compare with an additional 90° clockwise rotation as a deliberately wrong-direction control. These are not measured response coefficients for Terror. [Brunette et al. (2022)](https://tc.copernicus.org/articles/16/533/2022/) discuss the historical 2% rule, variable response, ocean currents and ice state. Here we omit currents, tides, hull drag, inertia, ice concentration, pressure and grounding depth. Ice may be immobile. The display ice is illustrative.
- **Shore:** screen the whole proposed segment (straight in lon/lat over each short step) against [GSHHG high-resolution land](COAST.md). If it touches land, reject the step. Either stop permanently at the last accepted position, or wait and test again next step. Neither is a beaching model. Mark any path leaving the study window as censored; never extrapolate unobserved positions to the end date.
- **Test:** sample distance to a reference in the broad mouth (68.84° N, 99° W), not the wreck. Score an approach within 10 km at any accepted fix, compare with the same criterion at the end, and separately check northbound crossings of a narrower entrance line at 68.84° N between 99.10° and 98.90° W. The circle includes water outside the bay; a line crossing is also only a geometric proxy. No track is steered toward either target. Counts are deterministic parameter combinations, not probabilities, ensemble members, independent trials or historical confidence.

## What changed the answer?

At six-hour resolution 546 of 630 matched settings first encounter the coast in each shore policy. If a blocked move stops the run, the closest approach across that group is 18.55 km. If another attempt is allowed, exactly one approaches within 10 km. Rotating the wind field's vectors clockwise by 90° produces no approaches in 1,260 controls; the closest fix is 76.03 km away. Nothing left the geographic domain. No final fix met the approach criterion, and no path crossed the entrance line northward.

**Track 853** (one-based) starts at nominal NNW, moves from 1 June, transfers 2.5% of wind speed with no turn and waits at the coast. Its closest fix is approximately 4.91 km south of the mouth reference on 12 September. It rejects **261 of 488** moves. The 20 m display encoding does not imply physical precision.

We then reran the identical **unrotated** grid at each step size. See [results](data/sensitivity.json) and `sensitivity.py`. No smaller or larger step replicated the close approach, even allowing a different track to replace it.

| Step | Track 853 minimum km | Minimum km across all 1,260 | Within 10 km | Crossings |
|---:|---:|---:|---:|---:|
| 1 h | 34.99 | 18.57 | 0 | 0 |
| 3 h | 33.89 | 14.45 | 0 | 0 |
| 6 h | 4.91 | 4.91 | 1 | 0 |
| 12 h | 34.90 | 14.61 | 0 | 0 |
| 24 h | 34.03 | 14.35 | 0 | 0 |

One step controls three things: where the wind is sampled, how far a rejected move would have gone, and how often a blocked ship gets another chance. Shorter steps do not add weather observations. The minimum uses accepted fixes, not continuous closest points. Lines between fixes in the viewer are interpolated for replay. A different coastline or a physical ice-contact model could change the result substantially.

A separate AI-assisted numerical audit used SciPy interpolation and an independent geodesic calculation to check the featured result at five resolutions. This verifies arithmetic, not historical assumptions. The reproducible public checks in `check.py` independently recompute packed-track distances with a quantization tolerance and test the recorded comparisons.

## Two historical challenges

**Release date.** [Paquette et al., Table 5](https://journalhosting.ucalgary.ca/index.php/arctic/article/download/77149/56600) give a 21 July median breakup date in the northwest crossing area in 1983–2020, using an ice concentration criterion below 90%. That is neither a test of ship mobility nor an estimate for 1848. It is a reason to question uninterrupted mobility starting on 1 June. None of the 540 unrotated six-hour scenarios released on or after 21 July reached 10 km; their closest fix was 25.86 km away. The weekly grid's first such release is 27 July.

**Prior season.** The two parts of the [Victory Point Note](HISTORY.md) provide a winter position and an inferred abandonment position about 33.42 km apart. An AI archival reviewer requested a check with the previous summer's wind. `prior.py` starts at the winter position reported in May 1847, freezes it until each candidate release date, applies the same 420 unique unrotated six-hour settings to June–September 1847, and assumes no subsequent movement through April 1848. Distance here means endpoint error relative to the nominal abandonment estimate, not distance to Terror Bay. There is only one winter origin; bearing variants would duplicate trials.

- 241 of 420 finish closer than staying fixed. Median endpoint error: 30.01 km. 36 finish within 10 km. None of those settings also yields an 1848 approach from the nominal origin.
- The featured rule misses by 33.72 km, versus 33.42 km for staying fixed. A difference that small is not meaningful given the uncertain endpoints. We have no evidence here that timing, response or ice conditions would repeat from one year to the next. This is a diagnostic, not held-out validation. We neither fitted coefficients to the prior season nor selected the best prior-season track for display.

## What the readers did

Twelve independent AI sessions (two readers per topic, six topics) received synthetic evidence summaries and a fixed menu of six challenges, not archive or web access. Ten responses passed format and quote checks. One test exceeded the length limit; another changed the evidence quote. The valid selections were starting position (2), ice release (2), wind direction (2), shore contact (2), endpoint (1), response factor (1). These counts describe test requests, not support for a conclusion. [Field notes](data/review.json) are edited interpretations, not transcripts. In particular, we vary the bearing, not a land-based origin, and show paired examples alongside the full grid rather than attributing numerical results to the readers. The additional archival and numerical audits were separate research tasks. The viewer never launches a run.

## Wind data and computation

NOAA-CIRES-DOE Twentieth Century Reanalysis V3 data provided by NOAA PSL, Boulder, Colorado, USA. [Daily 10 m files](https://downloads.psl.noaa.gov/Datasets/20thC_ReanV3/Dailies/10mSI/) `uwnd` (east) and `vwnd` (north), 1847 and 1848, m/s, 1° grid. SHA-256 values are pinned in `drift.py`. See [Compo et al. 2011](https://doi.org/10.1002/qj.776) and [Slivinski et al. 2019](https://doi.org/10.1002/qj.3598). This is a model reconstruction constrained by pressure observations, not measured local weather. Historical coverage is sparse; averaging over time and ensemble members smooths the winds. The response grid is not an atmospheric uncertainty ensemble.

Treat each UTC day as a constant field in time. Integrate from 1 June 00:00 through 1 October 00:00. At each step interpolate the vector spatially, add the turn to `atan2(east, north)` and advance along a WGS84 geodesic by speed × transfer fraction × seconds. The binary viewer paths are little-endian signed 16-bit pairs in units of 20 m relative to the centre in `study.json`, equirectangular, east then north, grouped by row then time. The computation uses unrounded wind and coordinates. Nearest-grid wind readouts, painted ice, the ship and the sea-level scene are for interpretation only. No precise wreck location is used.
