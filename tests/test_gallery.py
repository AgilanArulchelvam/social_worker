"""WP5: the component library. Every component renders in both formats with no script error, text
at or above the minimum size and inside the safe zone, and matches its approved frames; a changed
look is caught. Also: the map data rebuilds exactly from its pinned Natural Earth inputs."""
import json
import os
import shutil
import subprocess
import sys

import pytest

from tests.conftest import REPO

NODE = shutil.which("node")
ENV = {**os.environ, "NODE_PATH": str(REPO / "node_modules")}
needs_node = pytest.mark.skipif(not NODE, reason="node not installed")


def gallery(*args, timeout=900):
    r = subprocess.run([NODE, str(REPO / "scripts/gallery.mjs"), *args], cwd=REPO, capture_output=True,
                       text=True, timeout=timeout, env=ENV)
    return r.returncode, json.loads(r.stdout.strip().splitlines()[-1]), r.stdout


@needs_node
def test_every_component_matches_its_approved_frames():
    code, summary, out = gallery()
    assert code == 0, out
    demos = json.loads((REPO / "visuals/gallery/reference.json").read_text(encoding="utf-8"))["frames"]
    assert summary["frames"] == len(demos) >= 16 * 2 * 2       # 16 components, 2 formats, 2 moments


@needs_node
def test_a_changed_look_is_caught(tmp_path):
    ref = json.loads((REPO / "visuals/gallery/reference.json").read_text(encoding="utf-8"))
    key = "counter/landscape/end"
    ref["frames"][key] = [255 - v for v in ref["frames"][key]]     # as if the counter were redrawn
    bad = tmp_path / "ref.json"
    bad.write_text(json.dumps(ref), encoding="utf-8")
    code, summary, _ = gallery("--reference", str(bad), "--only", "counter")
    assert code == 1
    assert any(p.startswith(key + ": differs") for p in summary["problems"])


@needs_node
def test_text_outside_the_safe_zone_is_caught(tmp_path):
    """A demo that puts text in the portrait danger zone fails the run."""
    demos = REPO / "visuals/gallery/demos.js"
    original = demos.read_text(encoding="utf-8")
    try:
        demos.write_text(original.replace("top: ctx.portrait ? 900 : 700, name: 'A. Person'",
                                          "top: ctx.portrait ? 1500 : 700, name: 'A. Person'"), encoding="utf-8")
        code, summary, _ = gallery("--only", "name_card")
    finally:
        demos.write_text(original, encoding="utf-8")
    assert code == 1
    assert any("outside the safe zone" in p for p in summary["problems"])


def test_map_data_rebuilds_from_pinned_inputs():
    """scripts/mapdata.py --check rebuilds india.js from the cached Natural Earth files (downloading
    them once if needed) and compares byte for byte; the manifest records the file's hash."""
    import hashlib
    js = REPO / "visuals/data/india.js"
    manifest = json.loads((REPO / "visuals/data/manifest.json").read_text(encoding="utf-8"))
    assert manifest["files"][0]["sha256"] == hashlib.sha256(js.read_bytes()).hexdigest()
    r = subprocess.run([sys.executable, str(REPO / "scripts/mapdata.py"), "--check"], cwd=REPO,
                       capture_output=True, text=True, timeout=300)
    if r.returncode and "urlopen" in r.stderr:
        pytest.skip("Natural Earth not reachable and not cached")
    assert r.returncode == 0, r.stdout + r.stderr


def test_map_data_covers_the_pilot():
    text = (REPO / "visuals/data/india.js").read_text(encoding="utf-8")
    data = json.loads(text.split("india = ", 1)[1].rstrip(";\n"))
    for state in ("Tamil Nadu", "Kerala", "Uttar Pradesh", "Bihar", "Jammu and Kashmir", "Ladakh"):
        assert data["states"][state]["d"].startswith("M")
    assert data["disputed"] and all("India" in d["note"] for d in data["disputed"])
    assert "disputed" in data["convention"]
