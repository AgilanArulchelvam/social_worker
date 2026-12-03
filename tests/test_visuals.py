"""WP1b: the visual core, components and spike scene.

Builds the spike composition for each format, loads it in headless Chromium with the network
blocked, and checks: no script errors, type never under the minimum size, text inside the
format's safe zone (config/platforms.json), the same seed draws the same scene, and a scene that
asks for a cue the timing file lacks fails loudly. Also checks the token files are up to date.
"""
import json
import os
import shutil
import subprocess

import pytest

from tests.conftest import REPO

NODE = shutil.which("node")
pytestmark = pytest.mark.skipif(not NODE, reason="node not installed")
ENV = {**os.environ, "NODE_PATH": str(REPO / "node_modules")}

PROBE = r"""
const { chromium } = require('playwright');
(async () => {
  const [url, w, h, ...times] = process.argv.slice(2);
  const browser = await chromium.launch();
  const out = { errors: [], frames: {}, markup: [] };
  for (let load = 0; load < 2; load++) {
    const page = await browser.newPage({ viewport: { width: +w, height: +h } });
    page.on('pageerror', e => out.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') out.errors.push(m.text()); });
    await page.route(/^https?:/, r => r.abort());
    await page.goto(url);
    await page.waitForFunction(() => window.__swReady === true, null, { timeout: 20000 });
    out.markup.push(await page.evaluate(() => document.getElementById('root').innerHTML.length + ':' +
      [...document.querySelectorAll('#root path')].map(p => p.getAttribute('d')).join('|').length));
    if (load) break;
    for (const t of times) {
      out.frames[t] = await page.evaluate(t => {
        Object.values(window.__timelines)[0].seek(+t, false);
        const visible = el => { for (let e = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.5) return false; return true; };
        return [...document.querySelectorAll('[data-text]')].filter(visible).map(e => {
          const r = e.getBoundingClientRect();
          return { text: e.textContent, size: parseFloat(getComputedStyle(e).fontSize), l: r.left, t: r.top, r: r.right, b: r.bottom };
        });
      }, t);
    }
    out.missingCue = await page.evaluate(() => { try { SW.cues({ a: 1 }).b; return null; } catch (e) { return e.message; } });
    out.rng = await page.evaluate(() => { const a = SW.rng(7), b = SW.rng(7); return [a(), a(), a()].join() === [b(), b(), b()].join(); });
    await page.close();
  }
  console.log(JSON.stringify(out));
  await browser.close();
})();
"""

FORMATS = {"landscape": ("youtube", 1920, 1080), "portrait": ("reel", 1080, 1920)}


def build(fmt, out):
    subprocess.run([NODE, "--input-type=module", "-e",
                    f"import {{ build }} from {json.dumps((REPO / 'visuals/spike/build.mjs').as_uri())};"
                    f"build({json.dumps(fmt)}, {json.dumps(str(out))});"], check=True, cwd=REPO)


@pytest.fixture(scope="module")
def probes(tmp_path_factory):
    script = tmp_path_factory.mktemp("probe") / "probe.cjs"
    script.write_text(PROBE, encoding="utf-8")
    timing = json.loads((REPO / "visuals/spike/timing.json").read_text(encoding="utf-8"))
    # one moment in each shot, after its text has appeared
    times = [str(timing["cues"]["zoom"] - 0.3), str(timing["duration"] - 0.2)]
    results = {}
    for fmt, (_, w, h) in FORMATS.items():
        page = REPO / "visuals" / f"_test_{fmt}.html"     # inside the project, so its paths resolve
        try:
            build(fmt, page)
            r = subprocess.run([NODE, str(script), page.as_uri(), str(w), str(h), *times], cwd=REPO,
                               capture_output=True, text=True, timeout=180, env=ENV)
        finally:
            page.unlink(missing_ok=True)
        assert r.returncode == 0, r.stderr
        results[fmt] = json.loads(r.stdout.strip().splitlines()[-1])
    return results


@pytest.mark.parametrize("fmt", FORMATS)
def test_scene_builds_without_errors(probes, fmt):
    assert probes[fmt]["errors"] == []


@pytest.mark.parametrize("fmt", FORMATS)
def test_type_at_least_minimum_and_inside_safe_zone(probes, fmt):
    platform, w, h = FORMATS[fmt]
    style = json.loads((REPO / "config/visual_style.json").read_text(encoding="utf-8"))
    zone = json.loads((REPO / "config/platforms.json").read_text(encoding="utf-8"))["formats"][platform]["safe_zone"]
    minimum = style["type_min_px"][fmt]
    seen = 0
    for t, texts in probes[fmt]["frames"].items():
        for x in texts:
            seen += 1
            assert x["size"] >= minimum, (t, x)
            assert x["l"] >= zone["left"] - 1 and x["r"] <= w - zone["right"] + 1, (t, x)
            assert x["t"] >= zone["top"] - 1 and x["b"] <= h - zone["bottom"] + 1, (t, x)
    assert seen >= 4      # the check really looked at the title, tags, caption and card


@pytest.mark.parametrize("fmt", FORMATS)
def test_same_seed_same_drawing(probes, fmt):
    a, b = probes[fmt]["markup"]
    assert a == b
    assert probes[fmt]["rng"] is True


def test_missing_cue_fails_loudly(probes):
    assert 'cue "b"' in probes["landscape"]["missingCue"]


def test_token_files_match_visual_style():
    r = subprocess.run([NODE, "--input-type=module", "-e",
                        f"import fs from 'node:fs'; import {{ render }} from {json.dumps((REPO / 'scripts/tokens.mjs').as_uri())};"
                        f"const s = JSON.parse(fs.readFileSync({json.dumps(str(REPO / 'config/visual_style.json'))}, 'utf8'));"
                        "console.log(JSON.stringify(render(s)));"], capture_output=True, text=True, cwd=REPO, check=True)
    want = json.loads(r.stdout)
    assert (REPO / "visuals/core/tokens.css").read_text(encoding="utf-8") == want["css"], "run npm run tokens"
    assert (REPO / "visuals/core/tokens.js").read_text(encoding="utf-8") == want["js"], "run npm run tokens"


def test_scene_code_has_no_hard_coded_colours():
    """Colours come from the tokens (visual_style.json), never from scene or component code."""
    import re
    for f in [*(REPO / "visuals/components").glob("*.js"), REPO / "visuals/spike/scene.js", REPO / "visuals/core/core.js"]:
        found = re.findall(r"#[0-9A-Fa-f]{6}\b", f.read_text(encoding="utf-8"))
        assert not found, f"{f.name}: {found}"
