"""Illustrated surface: only the land/sea boundary is geographic. Not imagery."""

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

root = Path(__file__).parent / "data"
rng = np.random.default_rng(1848)
width, height = 3072, 4096


def noise(n):
    size = (int(height / n) + 1, int(width / n) + 1)
    return np.array(
        Image.fromarray(rng.standard_normal(size, dtype=np.float32)).resize(
            (width, height), Image.Resampling.BICUBIC
        )
    )


def field(start, layers, ratio):
    return sum(noise(start / 2**i) * (ratio**i) for i in range(layers))


wide = "--winter" in sys.argv
land = np.array(Image.open(root / ("winter-land.png" if wide else "land.png"))) > 0
# Distance field to catch coast light; non-square pixels on this local projection.
distance = (nd.distance_transform_edt(~land) - nd.distance_transform_edt(land)).astype(
    "f"
)
y, x = np.indices(land.shape, dtype="f")
base = field(450, 8, 0.71)
snow = field(190, 8, 0.72)
fracture = field(78, 7, 0.65)
y += 8 * fracture + 32 * base + 4 * snow
x += 8 * field(50, 6, 0.55) + 32 * snow
vein = nd.map_coordinates(field(180, 6, 0.62), [y, x], order=1, mode="reflect")
texture = nd.map_coordinates(noise(14), [y, x], order=1, mode="reflect")
del x, y
ice = np.clip((np.abs(vein) + 0.42 * texture + 0.28 * base - 0.94) * 1.7, 0, 1)
grain = noise(1)
sea = (
    np.exp(-np.abs(distance) / 34) * 0.56
    + 0.06 * base
    + 0.055 * fracture
    + 0.019 * grain
    + 0.30 * ice
    + 0.075 * texture
    + 0.023 * np.sin(distance * 2) * np.exp(-abs(distance) / 16)
)
hills = (0.74 * base + fracture * 0.21 + snow + 0.4 * texture) * np.clip(
    -distance / 12, 0, 1
) + np.minimum(-distance / 12, 1) * 5
slope = nd.sobel(hills, axis=0) * 0.17 + nd.sobel(hills, axis=1) * 0.24
light = (
    0.48
    + 0.23 * snow
    + 0.18 * base
    + 0.15 * fracture
    + 0.043 * grain
    + 0.16 * texture
    + 0.26 * slope
    + 0.13 * np.cos(hills * 7)
    + 0.46 * np.exp(-abs(distance) / 5)
)
image = np.empty((*land.shape, 3), dtype=np.uint8)
for k, (o, b, m, w) in enumerate(
    zip([10, 36, 49], [44, 89, 103], [57, 75, 82], [205, 217, 211])
):
    image[:, :, k] = np.clip(
        np.where(land, m + light * (w - m), o + sea * b + ice**2 * 24), 0, 255
    )
Image.fromarray(image).save(
    root / ("north.webp" if wide else "strait.webp"), quality=82 if wide else 87
)
