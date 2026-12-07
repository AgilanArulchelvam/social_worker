"""Download the approved CC0 3D assets into visuals/vendor/<source>/ and record them.

  python3 scripts/fetch_assets.py            # download what is missing, check every file
  python3 scripts/fetch_assets.py --check    # only check the files already there

Each asset here was approved by the creator before download (DECISIONS.md "3D assets",
7 Dec 2026). The download URL and its MD5 come from the source's own API; a file whose MD5
does not match is refused. The list of files, with source and licence, is written to
visuals/vendor/<source>/sources.json, which scripts/vendor.mjs adds to the vendor manifest.
"""
import argparse
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / "visuals" / "vendor"

# Poly Haven: every asset is CC0 (https://polyhaven.com/license).
POLYHAVEN_LICENCE = "CC0 1.0 (Poly Haven, https://polyhaven.com/license)"
# Textures for the 3D city: colour, OpenGL normal map, and ARM (AO, roughness, metal) at 1k.
# Building materials are neutral on purpose: colour in a city scene always means people.
TEXTURES = {
    "asphalt_02": "roads",
    "concrete_pavement": "pavements and blocks",
    "white_plaster_02": "light walls",
    "plaster_grey_04": "grey walls",
    "red_brick_03": "brick walls (desaturated in the scene)",
    "grey_roof_01": "flat roofs",
    "roof_slates_03": "pitched roofs",
    "leafy_grass": "parks and river banks",
}
TEXTURE_MAPS = {"Diffuse": "diff", "nor_gl": "nor_gl", "arm": "arm"}
TEXTURE_RES = "1k"
# Sky light for image-based lighting: a pure sky at sunset, low contrast.
HDRIS = {"kloppenheim_06_puresky": "sky light and reflections"}
HDRI_RES = "2k"

API = "https://api.polyhaven.com"
UA = {"User-Agent": "social-worker-asset-fetch/1"}


def get_json(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return json.load(r)


def md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def plan():
    """[(asset id, use, relative path, url, md5)] from the Poly Haven API."""
    out = []
    for aid, use in TEXTURES.items():
        files = get_json(f"{API}/files/{aid}")
        for key, short in TEXTURE_MAPS.items():
            f = files[key][TEXTURE_RES]["jpg"]
            out.append((aid, use, f"polyhaven/{aid}/{aid}_{short}_{TEXTURE_RES}.jpg", f["url"], f["md5"]))
    for aid, use in HDRIS.items():
        f = get_json(f"{API}/files/{aid}")["hdri"][HDRI_RES]["hdr"]
        out.append((aid, use, f"polyhaven/{aid}/{aid}_{HDRI_RES}.hdr", f["url"], f["md5"]))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true", help="check existing files only")
    args = ap.parse_args(argv)
    src_file = VENDOR / "polyhaven" / "sources.json"
    if args.check:
        rows = json.loads(src_file.read_text())["files"]
        bad = [r["path"] for r in rows if md5(VENDOR / r["path"]) != r["md5"]]
        print("\n".join(f"changed {b}" for b in bad) or f"{len(rows)} files ok")
        return 1 if bad else 0
    rows = []
    for aid, use, rel, url, want in plan():
        dest = VENDOR / rel
        if not (dest.exists() and md5(dest) == want):
            dest.parent.mkdir(parents=True, exist_ok=True)
            tmp = dest.with_suffix(dest.suffix + ".part")
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r, open(tmp, "wb") as f:
                while chunk := r.read(1 << 20):
                    f.write(chunk)
            if md5(tmp) != want:
                tmp.unlink()
                sys.exit(f"MD5 mismatch for {url}: refused")
            tmp.replace(dest)
            print(f"downloaded {rel} ({dest.stat().st_size // 1024} KB)")
        rows.append({"path": rel, "asset": aid, "use": use, "url": url, "md5": want,
                     "source": f"https://polyhaven.com/a/{aid}", "licence": POLYHAVEN_LICENCE})
    src_file.write_text(json.dumps({
        "_about": "CC0 assets approved by the creator (7 Dec 2026), fetched by scripts/fetch_assets.py.",
        "files": rows}, indent=2) + "\n")
    total = sum((VENDOR / r["path"]).stat().st_size for r in rows)
    print(f"{len(rows)} files, {total / 1e6:.1f} MB, recorded in {src_file.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
