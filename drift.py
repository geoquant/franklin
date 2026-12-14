"""Deterministic one-season thought experiment; read METHOD.md before interpreting."""

import hashlib
import itertools
import json
import subprocess
from pathlib import Path

import numpy as np
import shapely as geo
from netCDF4 import Dataset, num2date
from PIL import Image
from pyproj import Geod
from rasterio.features import rasterize
from rasterio.transform import from_bounds

from coast import BOUNDS, HERE

OUT = Path(__file__).resolve().parent / "data"
GEOD = Geod(ellps="WGS84")
LANDING = (-98 - 41 / 60, 69 + 37 / 60 + 42 / 3600)
MOUTH = (-99.0, 68.84)
SCALE = np.array([111.5 * np.cos(np.radians(69.5)), 111.5])
CENTRE = np.array([-100.0, 69.0])
DAYS = 122
DIGESTS = {
    "uwnd": "79fe938b7abde92ea848d67d181a900ef82bb13130aded48ad4f38ae5c5bd39b",
    "vwnd": "5873d587f3339db42cd77bcd2f3d5ccdb049290564ec8516bc71eaf9e799d862",
}
BASE = "https://downloads.psl.noaa.gov/Datasets/20thC_ReanV3/Dailies/10mSI/"


PRIOR = {
    "uwnd": "c7562bdcfc003ff4140e003ab5ff010cb106f5f18e9a110f8837f205c04d70d8",
    "vwnd": "779617c708202a14490ef9c285e3c31054fc71a7c236113c1613f22a189380bd",
}


def winds(year=1848):
    start, digests = {1848: (152, DIGESTS), 1847: (151, PRIOR)}[year]
    return wind_days(year, digests, start, DAYS, "06-01", "09-30")


def wind_days(year, digests, start, count, first, last, east=-92, north=73):
    lat = slice(155, north + 91)
    lon = slice(252, east + 361)
    fields = []
    for var, digest in digests.items():
        name = f"{var}.10m.{year}.nc"
        path = HERE / name
        if not path.is_file():
            subprocess.run(
                [
                    "curl",
                    "-q",
                    "--proto",
                    "=https",
                    "-fsSL",
                    "--max-time",
                    "240",
                    "-o",
                    str(path),
                    BASE + name,
                ],
                check=True,
            )
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError("Check the source revision for " + name)
        with Dataset(path) as d:
            t = d["time"]
            assert str(num2date(t[start], t.units))[:10] == f"{year}-{first}"
            assert str(num2date(t[start + count - 1], t.units))[:10] == f"{year}-{last}"
            assert np.all(d["lat"][lat] == np.arange(65, north + 1)) and np.all(
                d["lon"][lon] == np.arange(252, east + 361)
            )
            assert d[var].units == "m/s"
            field = d[var][start : start + count, lat, lon]
            assert not np.ma.getmaskarray(field).any() and np.isfinite(field).all()
            fields.append(np.asarray(field, dtype=float))
    return np.stack(fields, axis=-1)


def sample(grid, points):
    x, y = (points - np.array(BOUNDS[:2])).T
    i, j = x.astype(int), y.astype(int)
    u, v = (x - i)[:, None], (y - j)[:, None]
    return (1 - v) * ((1 - u) * grid[j, i] + u * grid[j, i + 1]) + v * (
        (1 - u) * grid[j + 1, i] + u * grid[j + 1, i + 1]
    )


def distance(p):
    return (
        GEOD.inv(
            p[:, 0], p[:, 1], np.full(len(p), MOUTH[0]), np.full(len(p), MOUTH[1])
        )[2]
        / 1000
    )


def motion(land, wind, steps=4, settings=None, origin=None):
    if settings is None:
        settings = np.array(
            list(
                itertools.product(
                    [0, 90],
                    [0, 1],
                    [326.25, 337.5, 348.75],
                    range(0, 92, 7),
                    [0.5, 1, 1.5, 2, 2.5],
                    [0, 20, 40],
                )
            )
        )
    rotate, wait, bearing, release, factor, turn = settings.T
    n = len(settings)
    x, y, _ = GEOD.fwd(
        np.full(n, LANDING[0]), np.full(n, LANDING[1]), bearing, np.full(n, 27780.0)
    )
    if origin is not None:
        x, y = np.full(n, origin[0]), np.full(n, origin[1])
    assert not geo.contains_xy(land, x, y).any()
    p = np.column_stack((x, y))
    track = [p.copy()]
    alive = np.ones(n, bool)
    near = distance(p)
    events = {
        k: np.full(n, -1, int)
        for k in ("contact", "exit", "approach", "cross", "closest")
    }
    events["closest"][:] = 0
    for k in range(DAYS * steps):
        a = np.flatnonzero(alive & (release * steps <= k))
        u, v = sample(wind[k // steps], p[a]).T
        direction = np.degrees(np.arctan2(u, v)) + turn[a] + rotate[a]
        nx, ny, _ = GEOD.fwd(
            p[a, 0], p[a, 1], direction, np.hypot(u, v) * factor[a] * (864 / steps)
        )
        proposal = np.column_stack((nx, ny))
        out = (nx <= -108) | (nx >= -92) | (ny <= 65) | (ny >= 73)
        events["exit"][a[out]] = k + 1
        alive[a[out]] = False
        a, proposal = a[~out], proposal[~out]
        segments = geo.linestrings(np.stack((p[a], proposal), axis=1))
        hits = geo.intersects(land, segments)
        reject = a[hits]
        events["contact"][reject[events["contact"][reject] < 0]] = k + 1
        alive[reject[wait[reject] == 0]] = False
        ok = a[~hits]
        new = proposal[~hits]
        north = (p[ok, 1] < MOUTH[1]) & (new[:, 1] >= MOUTH[1])
        c = ok[north]
        dx, dy = (new[north] - p[c]).T
        along = p[c, 0] + dx * (MOUTH[1] - p[c, 1]) / dy
        events["cross"][
            c[(along >= -99.1) & (along <= -98.9) & (events["cross"][c] < 0)]
        ] = k + 1
        p[ok] = new
        d = distance(new)
        events["approach"][ok[(d <= 10) & (events["approach"][ok] < 0)]] = k + 1
        events["closest"][ok[d < near[ok]]] = k + 1
        near[ok] = np.minimum(d, near[ok])
        track.append(p.copy())
    finish = (distance(p) <= 10) & (events["exit"] < 0)
    rows = []
    for i, (r, w, b, t, f, angle) in enumerate(settings.tolist()):
        rows.append(
            dict(
                rotate=int(r),
                wait=bool(w),
                bearing=b,
                release=int(t),
                factor=f,
                turn=int(angle),
                nearest=round(float(near[i]), 2),
                end=bool(finish[i]),
                **{k: int(v[i]) for k, v in events.items()},
            )
        )
    return np.stack(track, axis=1), rows


def main():
    OUT.mkdir(exist_ok=True)
    features = json.loads((HERE / "coast.geojson").read_text())["features"]
    land = geo.from_geojson((HERE / "coast.geojson").read_text())
    geo.prepare(land)
    wind = winds()
    paths, rows = motion(land, wind)
    # Positions quantized to 20 m for display only. No chart pixel enters the analysis.
    packed = np.rint((paths - CENTRE) * SCALE * 50)
    assert np.abs(packed).max() < 32767
    packed.astype("<i2").tofile(OUT / "tracks.bin")
    grid = rasterize(
        ((f["geometry"], 255) for f in features),
        out_shape=(4096, 3072),
        transform=from_bounds(*BOUNDS, 3072, 4096),
        dtype="uint8",
    )
    Image.fromarray(grid).save(OUT / "land.png")
    # Exploratory post-selection: vary step size on the nearest case and its bearing neighbours.
    audit = []
    for hours in [1, 3, 6, 12, 24]:
        settings = np.array([[0, 1, b, 0, 2.5, 0] for b in (326.25, 337.5, 348.75)])
        check, summary = motion(land, wind, 24 // hours, settings)
        if hours == 6:
            assert np.array_equal(check[1], paths[852])
        print(
            hours,
            "hour minimum km",
            summary[1]["nearest"],
            "crossing",
            summary[1]["cross"],
        )
        audit.append(
            {
                "hours": hours,
                "row": summary[1],
                "path": ((check[1] - CENTRE) * SCALE).round(3).tolist(),
            }
        )
    result = {
        "audit": audit,
        "days": DAYS,
        "scale": SCALE.tolist(),
        "centre": CENTRE.tolist(),
        "mouth": MOUTH,
        "bounds": BOUNDS,
        "wind": wind.round(2).tolist(),
        "rows": rows,
    }
    (OUT / "study.json").write_text(
        json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n"
    )
    for rotate, wait in itertools.product([0, 90], [False, True]):
        subset = [r for r in rows if r["rotate"] == rotate and r["wait"] == wait]
        print(
            "rotation",
            rotate,
            "wait",
            wait,
            len(subset),
            {
                k: sum(r[k] >= 0 for r in subset)
                for k in ["approach", "cross", "contact", "exit"]
            },
            "end",
            sum(r["end"] for r in subset),
            "closest km",
            min(r["nearest"] for r in subset),
        )


if __name__ == "__main__":
    main()
