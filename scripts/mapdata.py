"""Build visuals/data/india.js from Natural Earth (public domain), pinned to one commit.

    python scripts/mapdata.py            download (once, cached in output/mapdata/), check hashes, build
    python scripts/mapdata.py --check    rebuild from the cache and fail if visuals/data/india.js differs

What it writes: India's states and union territories, the neighbouring countries (clipped to the
frame) and every disputed area that involves India, all projected and simplified into a
1000-unit-wide box, as SVG path strings. Renders then need no map library and no network.

Projection: equirectangular with a standard parallel of 22°N (x scaled by cos 22°). Borders are
shown as administered, and every disputed area involving India is drawn separately so scenes can
hatch and dash it and name the convention on screen (decision D7).
"""
from __future__ import annotations

import hashlib
import json
import math
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "output" / "mapdata"
OUT = ROOT / "visuals" / "data" / "india.js"
MANIFEST = ROOT / "visuals" / "data" / "manifest.json"

COMMIT = "ca96624a56bd078437bca8184e78163e5039ad19"          # nvkelso/natural-earth-vector, 3 Dec 2026
BASE = f"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{COMMIT}/geojson"
FILES = {
    "ne_50m_admin_1_states_provinces.geojson": None,
    "ne_50m_admin_0_countries.geojson": None,
    "ne_10m_admin_0_disputed_areas.geojson": None,
}
LON0, LON1, LAT0, LAT1 = 66.0, 99.5, 5.0, 38.5               # frame, a little beyond India
STD_PARALLEL = 22.0
WIDTH = 1000.0
TOLERANCE = 0.7                                              # simplification, in output units
NEIGHBOURS = {"PAK", "CHN", "NPL", "BTN", "BGD", "MMR", "LKA", "AFG", "MDV"}


def fetch(name: str) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    p = CACHE / f"{COMMIT[:12]}-{name}"
    if not p.exists():
        with urllib.request.urlopen(f"{BASE}/{name}", timeout=120) as r:
            p.write_bytes(r.read())
    return p


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


KX = math.cos(math.radians(STD_PARALLEL))
SCALE = WIDTH / ((LON1 - LON0) * KX)
HEIGHT = round((LAT1 - LAT0) * SCALE, 1)


def project(lon: float, lat: float) -> tuple[float, float]:
    return (lon - LON0) * KX * SCALE, (LAT1 - lat) * SCALE


def clip(ring, lo_x, lo_y, hi_x, hi_y):
    """Sutherland-Hodgman: clip a closed ring to a rectangle."""
    def edge(pts, inside, cut):
        out = []
        for i, cur in enumerate(pts):
            prev = pts[i - 1]
            if inside(cur):
                if not inside(prev):
                    out.append(cut(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cut(prev, cur))
        return out

    def at_x(x):
        return lambda a, b: (x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))

    def at_y(y):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y)

    pts = ring
    for inside, cut in ((lambda p: p[0] >= lo_x, at_x(lo_x)), (lambda p: p[0] <= hi_x, at_x(hi_x)),
                        (lambda p: p[1] >= lo_y, at_y(lo_y)), (lambda p: p[1] <= hi_y, at_y(hi_y))):
        if not pts:
            break
        pts = edge(pts, inside, cut)
    return pts


def simplify(pts, tol):
    """Douglas-Peucker on an open polyline."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        norm = math.hypot(dx, dy) or 1e-9
        best, idx = -1.0, -1
        for i in range(a + 1, b):
            x, y = pts[i]
            d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / norm
            if d > best:
                best, idx = d, i
        if best > tol:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]


def rings(geom):
    if geom["type"] == "Polygon":
        return geom["coordinates"]
    if geom["type"] == "MultiPolygon":
        return [r for poly in geom["coordinates"] for r in poly]
    return []


def to_path(geom, *, clip_frame=False) -> str:
    parts = []
    for ring in rings(geom):
        pts = [project(lon, lat) for lon, lat in ring]
        if clip_frame:
            pts = clip(pts, -WIDTH * 0.9, -HEIGHT * 0.6, WIDTH * 1.9, HEIGHT * 1.6)   # edges stay off-screen
        if len(pts) < 3:
            continue
        # simplify as a closed ring: split at the point farthest from the first
        far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
        s = simplify(pts[:far + 1], TOLERANCE)[:-1] + simplify(pts[far:] + [pts[0]], TOLERANCE)[:-1]
        if len(s) < 3:
            continue
        xs = [p[0] for p in s]
        ys = [p[1] for p in s]
        if max(xs) - min(xs) < 1.2 and max(ys) - min(ys) < 1.2:
            continue                                         # specks smaller than a hairline
        parts.append("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in s) + "Z")
    return "".join(parts)


def centroid(geom) -> list[float]:
    """Area-weighted centroid of the largest ring, in output units (for labels)."""
    best, best_a = None, 0.0
    for ring in rings(geom):
        pts = [project(lon, lat) for lon, lat in ring]
        a = cx = cy = 0.0
        for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
            c = x1 * y2 - x2 * y1
            a += c
            cx += (x1 + x2) * c
            cy += (y1 + y2) * c
        if abs(a) > abs(best_a):
            best_a, best = a, (cx / (3 * a), cy / (3 * a))
    return [round(best[0], 1), round(best[1], 1)] if best else [0.0, 0.0]


def build() -> tuple[str, dict]:
    paths = {name: fetch(name) for name in FILES}
    hashes = {name: sha256(p) for name, p in paths.items()}
    load = lambda n: json.loads(paths[n].read_text(encoding="utf-8"))
    states = {}
    for f in load("ne_50m_admin_1_states_provinces.geojson")["features"]:
        p = f["properties"]
        if p.get("adm0_a3") == "IND":
            states[p["name"]] = {"d": to_path(f["geometry"]), "c": centroid(f["geometry"])}
    neighbours = {}
    for f in load("ne_50m_admin_0_countries.geojson")["features"]:
        p = f["properties"]
        if p.get("ADM0_A3") in NEIGHBOURS:
            d = to_path(f["geometry"], clip_frame=True)
            if d:
                neighbours[p["NAME"]] = d
    disputed = []
    for f in load("ne_10m_admin_0_disputed_areas.geojson")["features"]:
        p = f["properties"]
        note = p.get("NOTE_BRK") or ""
        if "India" in note:
            d = to_path(f["geometry"], clip_frame=True)
            if d:
                disputed.append({"note": note, "d": d})
    disputed.sort(key=lambda x: (x["note"], x["d"]))
    data = {
        "box": [WIDTH, HEIGHT],
        "projection": f"equirectangular, standard parallel {STD_PARALLEL}°N, lon {LON0}–{LON1}, lat {LAT0}–{LAT1}",
        "convention": "Borders as administered; disputed areas hatched",
        "source": f"Natural Earth (public domain), natural-earth-vector@{COMMIT[:12]}",
        "states": dict(sorted(states.items())),
        "neighbours": dict(sorted(neighbours.items())),
        "disputed": disputed,
    }
    js = ("// Generated by scripts/mapdata.py from Natural Earth (public domain). Do not edit.\n"
          "window.SW = window.SW || {};\nwindow.SW.data = window.SW.data || {};\n"
          "window.SW.data.india = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    manifest = {
        "_about": "Map data built by scripts/mapdata.py. `python scripts/mapdata.py --check` rebuilds and compares.",
        "files": [{"path": "india.js", "sha256": hashlib.sha256(js.encode()).hexdigest(),
                   "licence": "Public domain (Natural Earth, https://www.naturalearthdata.com/about/terms-of-use/)",
                   "source": {"repository": "https://github.com/nvkelso/natural-earth-vector", "commit": COMMIT,
                              "inputs": hashes}}],
    }
    return js, manifest


def main(argv) -> int:
    js, manifest = build()
    if "--check" in argv:
        same = OUT.exists() and OUT.read_text(encoding="utf-8") == js
        print("visuals/data/india.js is up to date" if same else "visuals/data/india.js differs: run scripts/mapdata.py")
        return 0 if same else 1
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(js, encoding="utf-8")
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    d = json.loads(js.split("india = ", 1)[1].rstrip(";\n"))
    print(f"wrote {OUT.relative_to(ROOT)}: {len(js) // 1024} KB, {len(d['states'])} states and UTs, "
          f"{len(d['neighbours'])} neighbours, {len(d['disputed'])} disputed areas, box {d['box']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
