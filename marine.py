"""Pinned GLORYS12V1 monthly means. See CURRENTS.md and WINTERS.md."""

import datetime as dt
import hashlib
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from numcodecs import blosc

from drift import HERE

BASE = "https://s3.waw3-1.cloudferro.com/mdl-arco-time-026/arco/GLOBAL_MULTIYEAR_PHY_001_030/cmems_mod_glo_phy_my_0.083deg-climatology_P1M-m_202311/timeChunked.zarr/"
CACHE = HERE / "glorys"


def load():
    pins = json.loads(Path(__file__).with_name("marine.json").read_text())

    def fetch(key):
        file = CACHE / key
        if not file.exists():
            file.parent.mkdir(parents=True, exist_ok=True)
            data = subprocess.check_output(
                [
                    "curl",
                    "-q",
                    "--proto",
                    "=https",
                    "--max-time",
                    "60",
                    "-fsSL",
                    BASE + key,
                ]
            )
            if hashlib.sha256(data).hexdigest() != pins[key]:
                raise ValueError("Source changed: " + key)
            file.write_bytes(data)
        data = file.read_bytes()
        if hashlib.sha256(data).hexdigest() != pins[key]:
            raise ValueError("Bad cached source: " + key)
        return data

    with ThreadPoolExecutor(max_workers=4) as pool:
        blocks = dict(zip(pins, pool.map(fetch, pins), strict=True))
    meta = json.loads(blocks[".zmetadata"])["metadata"]

    def chunk(name, key="0"):
        a = meta[name + "/.zarray"]
        return np.frombuffer(
            blosc.decompress(blocks[name + "/" + key]), a["dtype"]
        ).reshape(a["chunks"])

    epoch = dt.datetime(1950, 1, 1)

    def timestamp(raw):
        return epoch + dt.timedelta(hours=float(raw))

    assert [timestamp(t).month for t in chunk("time")] == list(range(1, 13))
    assert [
        timestamp(chunk("climatology_bounds", k).item()).date().isoformat()
        for k in ("0.0", "11.1")
    ] == ["1993-01-01", "2016-12-31"]
    assert np.isclose(chunk("elevation")[49], -0.494025)
    np.testing.assert_allclose(
        chunk("longitude")[864:1225], np.arange(361) / 12 - 108, atol=0.00001
    )
    np.testing.assert_allclose(
        chunk("latitude")[1740:1909], np.arange(169) / 12 + 65, atol=0.00001
    )
    fields = []
    for name in ("siconc", "usi", "vsi", "uo", "vo"):
        a = meta[name + "/.zattrs"]
        assert a["units"] == ("1" if name == "siconc" else "m s-1")
        suffix = ".49.3.0" if name in ("uo", "vo") else ".3.0"
        packed = np.stack(
            [
                chunk(name, str(m) + suffix).reshape(512, 2048)[204:373, 864:1225]
                for m in range(12)
            ]
        )
        fields.append(
            np.where(
                packed == a["missing_value"],
                np.nan,
                packed.astype(float) * a["scale_factor"] + a["add_offset"],
            )
        )
    data = np.stack(fields, axis=-1)
    # Common water support for the whole year, not a zero current on missing cells.
    data[:, ~np.isfinite(data).all(axis=(0, 3))] = np.nan
    assert np.isnan(data[:, 48, 108]).all()
    np.testing.assert_allclose(
        data[7, 48, 100, 3:], np.array([30, 57]) * 0.0006103701889514923
    )
    assert np.nanmin(data[:, :, :, 0]) >= 0 and np.nanmax(data[:, :, :, 0]) <= 1.001
    return data
