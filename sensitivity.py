"""Post-hoc test: if 853 fails, can another of the 1260 unrotated trials replace it?"""

import json

import numpy as np
import shapely as geo

from drift import HERE, OUT, motion, winds


def main():
    land = geo.from_geojson((HERE / "coast.geojson").read_text())
    geo.prepare(land)
    wind = winds()
    original = json.loads((OUT / "study.json").read_text())
    rows = [r for r in original["rows"] if r["rotate"] == 0]
    settings = np.array(
        [
            [
                r["rotate"],
                int(r["wait"]),
                r["bearing"],
                r["release"],
                r["factor"],
                r["turn"],
            ]
            for r in rows
        ]
    )
    result = []
    for hours in [1, 3, 6, 12, 24]:
        _, check = motion(land, wind, 24 // hours, settings)
        if hours == 6:
            assert check == rows
        assert all(r["exit"] == -1 for r in check)
        entry = {
            "hours": hours,
            "approaches": [i + 1 for i, r in enumerate(check) if r["approach"] >= 0],
            "crossings": [i + 1 for i, r in enumerate(check) if r["cross"] >= 0],
            "ends": [i + 1 for i, r in enumerate(check) if r["end"]],
            "closest": min(r["nearest"] for r in check),
            "trials": len(check),
        }
        result.append(entry)
        print(entry, flush=True)
    (OUT / "sensitivity.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    main()
