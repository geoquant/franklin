"""Offline public-artifact checks. No dependency on the private source cache."""

import datetime as dt
import json
import unittest
from pathlib import Path

import numpy as np
from PIL import Image
from pyproj import Geod

DATA = Path(__file__).resolve().parent / "data"


def read(name):
    return json.loads((DATA / name).read_text())


study = read("study.json")
rows = study["rows"]
tracks = np.fromfile(DATA / "tracks.bin", "<i2").reshape(len(rows), -1, 2) / 50


class DriftStudy(unittest.TestCase):
    def test_geography(self):
        self.assertEqual(study["bounds"], [-108, 65, -92, 73])
        self.assertEqual(study["centre"], [-100, 69])
        self.assertEqual(study["mouth"], [-99, 68.84])
        for name in ["land.png", "strait.webp"]:
            with Image.open(DATA / name) as im:
                self.assertEqual(im.size, (3072, 4096))
                im.verify()
        self.assertEqual(np.shape(study["wind"]), (122, 9, 17, 2))
        self.assertTrue(np.isfinite(study["wind"]).all())
        self.assertEqual(tracks.shape, (2520, 489, 2))
        fixes = tracks / np.array(study["scale"]) + study["centre"]
        self.assertTrue(((fixes > [-108, 65]) & (fixes < [-92, 73])).all())
        # Independent recomputation on the packed viewer paths, with allowance for quantization.
        g = Geod(ellps="WGS84")
        p = fixes.reshape(-1, 2)
        km = (
            g.inv(p[:, 0], p[:, 1], np.full(len(p), -99.0), np.full(len(p), 68.84))[
                2
            ].reshape(tracks.shape[:2])
            / 1000
        )
        np.testing.assert_allclose(
            km.min(axis=1), [r["nearest"] for r in rows], atol=0.023
        )
        self.assertEqual(np.where((km <= 10).any(axis=1))[0].tolist(), [852])
        self.assertEqual(np.where(km[852] <= 10)[0][0], 391)
        self.assertEqual(int(np.argmin(km[852])), 412)
        self.assertEqual(
            dt.date(1848, 6, 1) + dt.timedelta(days=412 // 4), dt.date(1848, 9, 12)
        )

    def test_grid(self):
        self.assertEqual(
            len(
                {
                    tuple(
                        r[k]
                        for k in [
                            "rotate",
                            "wait",
                            "release",
                            "bearing",
                            "turn",
                            "factor",
                        ]
                    )
                    for r in rows
                }
            ),
            2520,
        )
        for i, r in enumerate(rows):
            self.assertEqual(r["rotate"], 90 * (i // 1260))
            self.assertEqual(r["wait"], bool(i // 630 % 2))
            self.assertEqual((r["cross"], r["exit"], r["end"]), (-1, -1, False))
            self.assertTrue((tracks[i, : r["release"] * 4 + 1] == tracks[i, 0]).all())
            if r["contact"] >= 0 and not r["wait"]:
                self.assertTrue((tracks[i, r["contact"] - 1 :] == tracks[i, -1]).all())
        self.assertEqual([i for i, r in enumerate(rows) if r["approach"] >= 0], [852])
        self.assertEqual(sum(r["contact"] >= 0 for r in rows[:630]), 546)

    def test_steps(self):
        sweep = read("sensitivity.json")
        self.assertEqual([s["hours"] for s in sweep], [1, 3, 6, 12, 24])
        self.assertEqual([s["approaches"] for s in sweep], [[], [], [853], [], []])
        self.assertTrue(
            all(
                s["trials"] == 1260 and not s["crossings"] and not s["ends"]
                for s in sweep
            )
        )
        self.assertEqual(
            [a["row"]["nearest"] for a in study["audit"]],
            [34.99, 33.89, 4.91, 34.90, 34.03],
        )
        for a, s in zip(study["audit"], sweep, strict=True):
            self.assertEqual(a["hours"], s["hours"])
            self.assertEqual(len(a["path"]), 122 * 24 // a["hours"] + 1)
        path = np.array(study["audit"][2]["path"])
        np.testing.assert_allclose(path, tracks[852], atol=0.0101)
        self.assertEqual(int(np.sum((np.diff(path, axis=0) == 0).all(axis=1))), 261)

    def test_prior_season(self):
        prior = read("prior.json")
        self.assertEqual(np.shape(prior["paths"]), (420, 489, 2))
        self.assertEqual(np.shape(prior["wind"]), (122, 9, 17, 2))
        self.assertEqual(
            prior["indices"],
            [
                i
                for i, r in enumerate(rows)
                if r["rotate"] == 0 and r["bearing"] == 337.5
            ],
        )
        self.assertEqual(sum(m <= 10 for m in prior["misses"]), 36)
        self.assertEqual(round(prior["misses"][prior["indices"].index(852)], 2), 33.72)
        self.assertEqual(prior["report"]["still"], 33.42)
        self.assertTrue(
            all(
                rows[i]["approach"] == -1
                for i, km in zip(prior["indices"], prior["misses"], strict=True)
                if km <= 10
            )
        )

    def test_review_comparisons(self):
        menu = read("review.json")
        self.assertEqual(sum(q["votes"] for q in menu), 10)
        for q, field in zip(
            menu, ["bearing", "release", "rotate", "wait", None, "factor"], strict=True
        ):
            changed = {
                k
                for k in ["rotate", "wait", "bearing", "release", "factor", "turn"]
                if rows[852][k] != rows[q["other"]][k]
            }
            self.assertEqual(changed, {field} if field else set())


if __name__ == "__main__":
    unittest.main()
