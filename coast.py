"""Build a clipped GSHHG high-resolution ocean/land mask. See COAST.md."""

import hashlib
import io
import json
import subprocess
import zipfile
from pathlib import Path

import shapefile
import shapely
from shapely.geometry import LineString, MultiPolygon, Point, box, mapping, shape
from shapely.geometry.polygon import orient

HERE = Path.home() / ".local" / "share" / "franklin" / "sources"
ARCHIVE = HERE / "gshhg-shp-2.3.7.zip"
URL = "https://www.soest.hawaii.edu/pwessel/gshhg/" + ARCHIVE.name
SHA256 = "8dbbe7e071e77e9e75f2d639239099ebca8d5c16d6a07df8169729d49f15cf41"
BOUNDS = (-108, 65, -92, 73)


def polygons(bounds=BOUNDS):
    HERE.mkdir(mode=0o700, parents=True, exist_ok=True)
    if not ARCHIVE.exists():
        subprocess.run(
            [
                "curl",
                "-q",
                "--proto",
                "=https",
                "-fLsS",
                "--max-time",
                "300",
                "--retry",
                "2",
                "-o",
                str(ARCHIVE),
                URL,
            ],
            check=True,
        )
    with ARCHIVE.open("rb") as f:
        digest = hashlib.sha256()
        for chunk in iter(lambda: f.read(1048576), b""):
            digest.update(chunk)
    if digest.hexdigest() != SHA256:
        raise ValueError(f"Bad SHA256; remove {ARCHIVE} and retry")
    with zipfile.ZipFile(ARCHIVE) as z:
        shp = io.BytesIO(z.read("GSHHS_shp/h/GSHHS_h_L1.shp"))
    region = box(*bounds)
    with shapefile.Reader(shp=shp) as reader:
        for record in reader.iterShapes(bbox=bounds):
            clipped = shape(record.__geo_interface__).intersection(region)
            for part in shapely.get_parts(clipped):
                if part.geom_type == "Polygon" and not part.is_empty:
                    yield orient(part, sign=1.0)


def main():
    parts = list(polygons())
    mask = MultiPolygon(parts)
    if not mask.is_valid or mask.bounds != BOUNDS:
        raise ValueError((mask.bounds, shapely.is_valid_reason(mask)))
    if not mask.contains(Point(-97, 69)) or mask.intersects(Point(-100, 69.5)):
        raise ValueError("King William Island / Victoria Strait coverage check failed")
    # The broad bay entrance should be ocean, with land on each flank.
    entrance = LineString([(-99.10, 68.84), (-98.90, 68.84)])
    if mask.intersects(entrance) or not all(
        mask.contains(Point(x, 68.84)) for x in (-99.17, -98.70)
    ):
        raise ValueError("Terror Bay entrance check failed")
    features = [
        {"type": "Feature", "properties": {}, "geometry": mapping(p)} for p in parts
    ]
    data = {"type": "FeatureCollection", "bbox": BOUNDS, "features": features}
    path = HERE / "coast.geojson"
    path.write_text(json.dumps(data, separators=(",", ":"), allow_nan=False) + "\n")
    print(
        f"{len(parts)} polygons, {shapely.get_num_coordinates(mask)} coordinates, {mask.bounds}"
    )


if __name__ == "__main__":
    main()
