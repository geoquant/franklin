"""Exploratory prior-season check requested by the historical reviewer. No calibration.

One reported winter position, no alternative origins. Test all 420 unrotated
settings with 1847 winds. Freeze from October to abandonment. Report distance
from every endpoint to the nominal April 1848 estimate; compare with staying
fixed and tabulate settings within 10 km. Highlight the 1848 near-miss settings,
not the best fit to this record. See METHOD.md for important limitations.
"""

import json

import numpy as np
import shapely as geo

from drift import CENTRE, GEOD, HERE, LANDING, OUT, SCALE, motion, winds

WINTER = (-98 - 23 / 60, 70 + 5 / 60)


def main():
    land = geo.from_geojson((HERE / "coast.geojson").read_text())
    geo.prepare(land)
    src = json.loads((OUT / "study.json").read_text())["rows"]
    ids = [i for i, r in enumerate(src) if not r["rotate"] and r["bearing"] == 337.5]
    settings = np.array(
        [
            [
                0,
                int(src[i]["wait"]),
                337.5,
                src[i]["release"],
                src[i]["factor"],
                src[i]["turn"],
            ]
            for i in ids
        ]
    )
    wind = winds(1847)
    tracks, rows = motion(land, wind, settings=settings, origin=WINTER)
    assert len(rows) == 420 and all(r["exit"] == -1 for r in rows)
    target = GEOD.fwd(*LANDING, 337.5, 27780)[:2]
    still = GEOD.inv(*WINTER, *target)[2] / 1000
    misses = (
        GEOD.inv(*tracks[:, -1].T, np.full(420, target[0]), np.full(420, target[1]))[2]
        / 1000
    )
    report = {
        "still": round(still, 2),
        "median": round(float(np.median(misses)), 2),
        "closer": int((misses < still).sum()),
        "within10": int((misses <= 10).sum()),
        "featured": round(float(misses[ids.index(852)]), 2),
    }
    print(report)
    result = {
        "report": report,
        "indices": ids,
        "misses": misses.round(3).tolist(),
        "wind": wind.round(2).tolist(),
        "paths": np.rint((tracks - CENTRE) * SCALE * 50).astype(int).tolist(),
    }
    (OUT / "prior.json").write_text(
        json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n"
    )


if __name__ == "__main__":
    main()
