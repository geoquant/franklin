"""Paired drift counterfactuals; the ocean and ice are modern analogues."""

import datetime as dt
import itertools
import json

import numpy as np
import shapely as geo
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_bounds

import marine
from coast import polygons
from drift import (
    CENTRE,
    DIGESTS,
    GEOD,
    LANDING,
    MOUTH,
    OUT,
    SCALE,
    distance,
    sample,
    wind_days,
)

START = dt.date(1848, 4, 22)
STOP = dt.date(1850, 10, 1)
DAYS = (STOP - START).days
RULES = ["full", "noCurrent", "fixedPack", "freeze"]
PINS = {
    1848: DIGESTS,
    1849: {
        "uwnd": "9032836cecf3b08bd77222b58c1346322794399487f9dbd5bbca9aeda7924486",
        "vwnd": "27866b23fa85c5d7faf6af7dd8fdde2fa63494a27b52492563659761e6280a41",
    },
    1850: {
        "uwnd": "3225d70b4e0a8a0238e97f73a82f258a90fa83e03a23020d70bb257b7758eeff",
        "vwnd": "aedb8e519e9ea04be4b7d17cdf26fd887ccaee1d75cb2b5f8dc7dc99d82a1c03",
    },
}


def weather():
    chunks = []
    for year, digests in PINS.items():
        jan = dt.date(year, 1, 1)
        first = max(START, jan)
        end = min(STOP, dt.date(year + 1, 1, 1))
        chunks.append(
            wind_days(
                year,
                digests,
                (first - jan).days,
                (end - first).days,
                first.isoformat()[5:],
                (end - dt.timedelta(days=1)).isoformat()[5:],
                east=-78,
                north=79,
            )
        )
    return np.concatenate(chunks)


def values(grid, p):
    i, j = np.rint((p - [-108, 65]) * 12).astype(int).T
    return grid[j, i]


def velocity(local, wind, threshold, leeway, rule, month):
    pack = local[:, 0] >= threshold
    water = wind * leeway[:, None] + local[:, 3:5] * (rule != 1)[:, None]
    ice = local[:, 1:3] * (rule != 2)[:, None]
    v = np.where(pack[:, None], ice, water)
    if month >= 11 or month <= 5:
        v[rule == 3] = 0
    return v


def run(ocean, winds, land, hours):
    choices = list(
        itertools.product(
            range(4),
            [326.25, 337.5, 348.75],
            [0, 90, 132],
            [0.5, 0.75, 0.9],
            [0, 0.01, 0.02],
            [False, True],
        )
    )
    assert START + dt.timedelta(days=90) == dt.date(
        1848, 7, 21
    ) and START + dt.timedelta(days=132) == dt.date(1848, 9, 1)
    rule, bearing, release, threshold, leeway, wait = np.array(choices).T
    n = len(choices)
    per = 24 // hours
    x, y, _ = GEOD.fwd(
        np.full(n, LANDING[0]), np.full(n, LANDING[1]), bearing, np.full(n, 27780.0)
    )
    p = np.column_stack((x, y))
    assert land.query(geo.points(p), predicate="intersects").size == 0
    near = distance(p)
    blocked = np.zeros(n, int)
    hits = np.zeros(n, int)
    stopped = np.zeros(n, bool)
    exits = np.full(n, -1, int)
    cross = np.full(n, -1, int)
    close = np.full(n, -1, int)
    history = [p.copy()]
    winter = np.zeros(n)
    winter_net = []
    for day in range(DAYS):
        date = START + dt.timedelta(days=day)
        month = date.month
        grid = ocean[month - 1]
        if (month, date.day) == (11, 1):
            before = p.copy()
        if (month, date.day) == (6, 1) and date.year > 1848:
            winter_net.append(
                np.where(exits < 0, GEOD.inv(*before.T, *p.T)[2] / 1000, np.nan)
            )
        for step in range(per):
            k = day * per + step + 1
            local = values(grid, p)
            assert np.isfinite(local).all()
            v = velocity(local, sample(winds[day], p), threshold, leeway, rule, month)
            speed = np.hypot(*v.T)
            a = np.flatnonzero((release <= day) & ~stopped & (speed > 0))
            if not len(a):
                continue
            angles = np.degrees(np.arctan2(*v[a].T))
            length = speed[a] * hours * 3600
            nx, ny, _ = GEOD.fwd(*p[a].T, angles, length)
            q = np.column_stack((nx, ny))
            inside = ((q > [-108, 65]) & (q < [-78, 79])).all(axis=1)
            exits[a[~inside]] = k
            stopped[a[~inside]] = True
            a, q, length = a[inside], q[inside], length[inside]
            segments = geo.linestrings(np.stack((p[a], q), axis=1))
            hit = np.zeros(len(a), bool)
            lines, polys = land.query(segments)
            hit[lines[geo.intersects(land.geometries[polys], segments[lines])]] = True
            missing = ~np.isfinite(values(grid, q)[:, 0]) & ~hit
            blocked[a[missing]] += 1
            hits[a[hit]] += 1
            stopped[a[hit]] = wait[a[hit]] == 0
            valid = ~(hit | missing)
            ok = a[valid]
            new = q[valid]
            north = (p[ok, 1] < MOUTH[1]) & (new[:, 1] >= MOUTH[1])
            ids = ok[north]
            dx, dy = (new[north] - p[ids]).T
            along = p[ids, 0] + dx * (MOUTH[1] - p[ids, 1]) / dy
            cross[ids[(along >= -99.10) & (along <= -98.90) & (cross[ids] < 0)]] = k
            if month >= 11 or month <= 5:
                winter[ok] += length[valid] / 1000
            p[ok] = new
            d = distance(new)
            near[ok] = np.minimum(near[ok], d)
            close[ok[(d <= 10) & (close[ok] < 0)]] = k
        history.append(p.copy())
        # Post-hoc matched window: 120 days before the first censoring.
        if day + 1 == 120:
            assert (exits < 0).all()
            at120 = distance(p)
            minimum120 = near.copy()
    rows = []
    for i, (model, b, r, c, w, retry) in enumerate(choices):
        rows.append(
            {
                "rule": RULES[model],
                "bearing": b,
                "release": r,
                "threshold": c,
                "leeway": w,
                "wait": retry,
                "nearest": round(float(near[i]), 3),
                "at120": round(float(at120[i]), 3),
                "minimum120": round(float(minimum120[i]), 3),
                "approach": int(close[i]),
                "cross": int(cross[i]),
                "maskBlocks": int(blocked[i]),
                "shoreBlocks": int(hits[i]),
                "winterKm": round(float(winter[i]), 3),
                "exit": int(exits[i]),
                "winterNet": [
                    round(float(a[i]), 3) if np.isfinite(a[i]) else None
                    for a in winter_net
                ],
            }
        )
    return rows, np.stack(history, axis=1)


def main():
    ocean = marine.load()
    winds = weather()
    assert len(winds) == DAYS
    bounds = (-108, 65, -78, 79)
    coast = list(polygons(bounds))
    land = geo.STRtree(coast)
    mask = rasterize(
        ((part, 255) for part in coast),
        out_shape=(4096, 3072),
        transform=from_bounds(*bounds, 3072, 4096),
        dtype="uint8",
    )
    Image.fromarray(mask).save(OUT / "winter-land.png")
    geo.prepare(land.geometries)
    report = {}
    for h in (6, 3):
        rows, paths = run(ocean, winds, land, h)
        report[str(h)] = rows
        for rule in RULES:
            sub = [r for r in rows if r["rule"] == rule]
            print(
                h,
                rule,
                "minimum",
                min(r["nearest"] for r in sub),
                {
                    k: sum(r[k] > 0 for r in sub)
                    for k in [
                        "cross",
                        "approach",
                        "maskBlocks",
                        "shoreBlocks",
                        "winterKm",
                    ]
                },
                flush=True,
            )
        if h == 6:
            chart = np.rint((paths - CENTRE) * SCALE * 20)
            assert np.abs(chart).max() < 32767
            chart.astype("<i2").tofile(OUT / "winter-tracks.bin")
    # 0.1 mm/s, 0.01 percentage point; mask sentinel in every component.
    quant = np.rint(ocean * 10000)
    assert np.nanmax(abs(quant)) < 32767
    np.where(np.isnan(quant), -32768, quant).astype("<i2").tofile(OUT / "season.bin")
    (OUT / "winters.json").write_text(
        json.dumps(
            {"start": START.isoformat(), "days": DAYS, "runs": report},
            separators=(",", ":"),
            allow_nan=False,
        )
        + "\n"
    )


if __name__ == "__main__":
    main()
