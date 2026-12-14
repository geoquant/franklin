"""Offline checks on the winter experiment and published viewer assets."""

import datetime as dt
import json
import unittest

import numpy as np

from drift import CENTRE, OUT, SCALE, distance
from winters import DAYS, START, STOP, velocity

study = json.loads((OUT / "winters.json").read_text())
tracks = (
    np.fromfile(OUT / "winter-tracks.bin", "<i2").reshape(4, 162, DAYS + 1, 2)
    / 20
    / SCALE
    + CENTRE
)


class Winters(unittest.TestCase):
    def test_time_and_mask(self):
        self.assertEqual(study["start"], START.isoformat())
        self.assertEqual(START + dt.timedelta(days=study["days"]), STOP)
        self.assertEqual(START + dt.timedelta(days=120), dt.date(1848, 8, 20))
        ocean = np.fromfile(OUT / "season.bin", "<i2").reshape(12, 169, 361, 5)
        self.assertTrue((ocean[:, 48, 108] == -32768).all())
        self.assertEqual(ocean[7, 54, 96, 3:].tolist(), [629, 0])
        self.assertTrue(
            (
                (ocean[:, :, :, 0] == -32768)
                | ((ocean[:, :, :, 0] >= 0) & (ocean[:, :, :, 0] <= 10000))
            ).all()
        )
        self.assertEqual(ocean[7, 48, 100, 3:].tolist(), [183, 348])

    def test_separate_forcing_terms(self):
        local = np.tile([0.8, 0.03, -0.01, -0.05, 0.08], (4, 1))
        wind = np.tile([2.0, 1.0], (4, 1))

        def v(t, month):
            return velocity(
                local, wind, np.full(4, t), np.full(4, 0.01), np.arange(4), month
            )

        np.testing.assert_allclose(
            v(0.8, 8), [[0.03, -0.01], [0.03, -0.01], [0, 0], [0.03, -0.01]]
        )
        np.testing.assert_allclose(
            v(0.9, 8), [[-0.03, 0.09], [0.02, 0.01], [-0.03, 0.09], [-0.03, 0.09]]
        )
        for month in (11, 12, 1, 5):
            np.testing.assert_array_equal(v(0.75, month)[3], [0, 0])
            np.testing.assert_array_equal(v(0.9, month)[3], [0, 0])

    def test_pairing_and_outcomes(self):
        for step, rows in study["runs"].items():
            self.assertEqual(len(rows), 648)
            self.assertEqual(
                [
                    sum(r["exit"] > 0 for r in rows[i : i + 162])
                    for i in range(0, 648, 162)
                ],
                {"6": [77, 16, 82, 88], "3": [42, 0, 42, 44]}[step],
            )
            self.assertTrue(all(r["approach"] == r["cross"] == -1 for r in rows))
            self.assertTrue(
                all(r["exit"] == -1 or r["exit"] * int(step) > 120 * 24 for r in rows)
            )
            early = []
            for i, r in enumerate(rows[:162]):
                pair = rows[i::162]
                self.assertEqual(
                    [v["rule"] for v in pair],
                    ["full", "noCurrent", "fixedPack", "freeze"],
                )
                for key in ("release", "threshold", "leeway", "bearing", "wait"):
                    self.assertEqual(len({v[key] for v in pair}), 1)
                self.assertEqual(pair[3]["winterKm"], 0)
                if r["release"] <= 120:
                    early.append(pair[:2])
                else:
                    self.assertEqual(r["at120"], pair[1]["at120"])
            self.assertEqual(len(early), 108)
            self.assertTrue(all(a["at120"] > b["at120"] + 31 for a, b in early))
            self.assertEqual(
                sum(a["minimum120"] == b["minimum120"] for a, b in early), 84
            )
            self.assertEqual(
                sum(a["minimum120"] > b["minimum120"] for a, b in early), 24
            )

    def test_daily_positions(self):
        rows = study["runs"]["6"]
        d = distance(tracks[:, :, 120].reshape(-1, 2))
        np.testing.assert_allclose(d, [r["at120"] for r in rows], atol=0.045)
        # Post-hoc endpoint check includes adjacent days before the first exits.
        early = [i for i, r in enumerate(rows[:162]) if r["release"] < 120]
        d = distance(tracks[:2, early, 102:130].reshape(-1, 2)).reshape(2, 108, 28)
        self.assertTrue(np.all(d[0] > d[1] + 1))
        for i, r in enumerate(rows):
            p = tracks[i // 162, i % 162]
            self.assertTrue((p[: r["release"] + 1] == p[0]).all())
            if r["exit"] > 0:
                self.assertTrue((p[(r["exit"] + 3) // 4 :] == p[-1]).all())
                self.assertGreater(p[-1, 0], -78.6)
        for year in [1848, 1849]:
            a = (dt.date(year, 11, 1) - START).days
            b = (dt.date(year + 1, 6, 1) - START).days
            self.assertTrue(np.all(tracks[3, :, a : b + 1] == tracks[3, :, a : a + 1]))
        self.assertEqual(rows[139]["winterNet"], [20.66, 57.127])
        self.assertEqual(rows[63]["at120"], 461.099)
        self.assertEqual(rows[225]["at120"], 193.537)


if __name__ == "__main__":
    unittest.main()
