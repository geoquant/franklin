"""Loopback static viewer; no directories, dotfiles or execution routes."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
FILES = {
    "index.html",
    "winters.html",
    "winters.css",
    "winters.js",
    "data/north.webp",
    "data/season.bin",
    "data/winter-tracks.bin",
    "data/winters.json",
    "franklin.css",
    "franklin.js",
    "ocean.js",
    "vendor/three.module.min.js",
    "vendor/three.core.min.js",
    "data/strait.webp",
    "data/tracks.bin",
    "data/study.json",
    "data/sensitivity.json",
    "data/prior.json",
    "data/review.json",
}


class Static(SimpleHTTPRequestHandler):
    def send_head(self):
        name = urlsplit(self.path).path[1:] or "index.html"
        if name not in FILES or (ROOT / name).resolve() != ROOT / name:
            self.send_error(404)
            return None
        self.path = "/" + name
        self.directory = str(ROOT)
        return super().send_head()


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8221), Static).serve_forever()
