"""The vendored fonts and GSAP load in headless Chromium from local files, with the network blocked."""
import json
import shutil
import subprocess

import pytest

from tests.conftest import REPO

SCRIPT = r"""
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.route(/^https?:/, r => r.abort());           // no network: everything must be local
  await page.goto(process.argv[2]);              // argv: node, script, url
  const out = await page.evaluate(async () => {
    await document.fonts.ready;
    const fams = ['"Fraunces Variable"', '"Inter Variable"', '"IBM Plex Mono"'];
    return { gsap: typeof gsap !== 'undefined' && gsap.version,
             // document.fonts.load resolves to the faces it actually loaded: [] would mean a miss
             fonts: Object.fromEntries(await Promise.all(fams.map(async f =>
               [f, (await document.fonts.load(`32px ${f}`, 'Āgra Đà Nẵng 1947')).filter(x => x.status === 'loaded').length]))) };
  });
  console.log(JSON.stringify(out));
  await browser.close();
})();
"""


@pytest.mark.skipif(not shutil.which("node"), reason="node not installed")
def test_fonts_and_gsap_load_offline(tmp_path):
    vendor = (REPO / "visuals" / "vendor").as_uri()
    page = tmp_path / "check.html"
    page.write_text(
        f"""<!doctype html><html><head><link rel="stylesheet" href="{vendor}/fonts/fonts.css">
<script src="{vendor}/gsap/gsap.min.js"></script></head><body>
<p style="font-family:'Fraunces Variable'">Āgra</p><p style="font-family:'Inter Variable'">Đà Nẵng</p>
<p style="font-family:'IBM Plex Mono'">1947</p></body></html>""", encoding="utf-8")
    script = tmp_path / "check.cjs"
    script.write_text(SCRIPT, encoding="utf-8")
    r = subprocess.run([shutil.which("node"), str(script), page.as_uri()], cwd=REPO,
                       capture_output=True, text=True, timeout=120,
                       env={**__import__("os").environ, "NODE_PATH": str(REPO / "node_modules")})
    assert r.returncode == 0, r.stderr
    out = json.loads(r.stdout.strip().splitlines()[-1])
    assert out["gsap"] == "3.15.0"
    assert all(n >= 1 for n in out["fonts"].values()), out["fonts"]   # latin + latin-ext faces
