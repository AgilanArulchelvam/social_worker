// Visual regression for the component library (WP5).
//   node scripts/gallery.mjs                 check every demo against visuals/gallery/reference.json
//   node scripts/gallery.mjs --update        re-record the reference frames (only after the creator approves the look)
//   node scripts/gallery.mjs --sheet         also write contact sheets to output/gallery/<format>.png
//   node scripts/gallery.mjs --reference F   compare against another reference file (tests)
//   node scripts/gallery.mjs --only a,b      just these demos
// Each demo in visuals/gallery/demos.js is rendered in headless Chromium (network blocked) at the
// middle and the end of its run, in both formats. A frame is reduced to a small greyscale thumbnail
// and compared with the approved one: the mean absolute difference must stay within
// visual_style.json regression.max_mean_diff. It also fails on any script error, any text under the
// format's minimum size, and any text outside the platform's safe zone.
// The last line of output is a JSON summary.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : null);
const REF = opt('--reference') || path.join(ROOT, 'visuals', 'gallery', 'reference.json');
const style = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'visual_style.json'), 'utf8'));
const platforms = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'platforms.json'), 'utf8')).formats;
const { thumb_px: THUMB, max_mean_diff: MAX_DIFF } = style.regression;
const FORMATS = { landscape: ['youtube', 1920, 1080], portrait: ['reel', 1080, 1920] };
const frameUrl = pathToFileURL(path.join(ROOT, 'visuals', 'gallery', 'frame.html')).href;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route(/^https?:/, (r) => r.abort());
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`${frameUrl}?demo=counter&format=landscape`);
await page.waitForFunction(() => window.__swReady === true, null, { timeout: 20000 });
let demos = await page.evaluate(() => Object.fromEntries(Object.entries(SW.DEMOS).map(([k, d]) => [k, d.dur])));
if (opt('--only')) demos = Object.fromEntries(opt('--only').split(',').map((k) => [k, demos[k]]));

const thumbs = {};
const problems = [];
const shots = { landscape: [], portrait: [] };
for (const [name, dur] of Object.entries(demos)) {
  for (const [format, [platform, w, h]] of Object.entries(FORMATS)) {
    errors.length = 0;
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${frameUrl}?demo=${name}&format=${format}`);
    try {
      await page.waitForFunction(() => window.__swReady === true, null, { timeout: 20000 });
    } catch {
      problems.push(`${name} ${format}: did not build (${errors.join('; ') || 'timeout'})`);
      continue;
    }
    for (const t of [dur / 2, dur]) {
      await page.evaluate((t) => { window.__tl.seek(t, false); }, t);
      const png = await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h } });
      const key = `${name}/${format}/${t === dur ? 'end' : 'mid'}`;
      thumbs[key] = await thumb(png, w, h);
      if (t === dur) shots[format].push({ name, png });
    }
    // text checks at the end, when everything is on screen
    const zone = platforms[platform].safe_zone, minPx = style.type_min_px[format];
    const texts = await page.evaluate(() => {
      const visible = (el) => { for (let e = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.5) return false; return true; };
      return [...document.querySelectorAll('[data-text]')].filter(visible).map((e) => {
        const r = e.getBoundingClientRect();
        return { text: e.textContent, size: parseFloat(getComputedStyle(e).fontSize), l: r.left, t: r.top, r: r.right, b: r.bottom };
      });
    });
    for (const x of texts) {
      if (x.size < minPx) problems.push(`${name} ${format}: "${x.text}" is ${x.size}px, under ${minPx}px`);
      if (x.l < zone.left - 1 || x.r > w - zone.right + 1 || x.t < zone.top - 1 || x.b > h - zone.bottom + 1) {
        problems.push(`${name} ${format}: "${x.text}" is outside the safe zone (${Math.round(x.l)},${Math.round(x.t)})–(${Math.round(x.r)},${Math.round(x.b)})`);
      }
    }
    for (const e of errors) problems.push(`${name} ${format}: ${e}`);
  }
}

async function thumb(png, w, h) {
  const tw = w >= h ? THUMB : Math.round((THUMB * w) / h), th = w >= h ? Math.round((THUMB * h) / w) : THUMB;
  return page.evaluate(async ({ b64, tw, th }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = tw; c.height = th;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, tw, th);
    const d = g.getImageData(0, 0, tw, th).data, out = [];
    for (let i = 0; i < d.length; i += 4) out.push(Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]));
    return out;
  }, { b64: png.toString('base64'), tw, th });
}

const diffs = {};
if (flag('--update')) {
  fs.writeFileSync(REF, JSON.stringify({ _about: 'Approved frames for scripts/gallery.mjs: greyscale thumbnails, one per demo, format and moment. Update only after the creator approves the look.', thumb_px: THUMB, frames: thumbs }) + '\n');
} else {
  const ref = fs.existsSync(REF) ? JSON.parse(fs.readFileSync(REF, 'utf8')).frames : {};
  for (const [key, cur] of Object.entries(thumbs)) {
    const want = ref[key];
    if (!want || want.length !== cur.length) { problems.push(`${key}: no approved reference frame`); continue; }
    let s = 0;
    for (let i = 0; i < cur.length; i++) s += Math.abs(cur[i] - want[i]);
    diffs[key] = s / cur.length / 255;
    if (diffs[key] > MAX_DIFF) problems.push(`${key}: differs from the approved frame by ${(diffs[key] * 100).toFixed(2)}% (limit ${(MAX_DIFF * 100).toFixed(2)}%)`);
  }
}

if (flag('--sheet')) {
  const out = path.join(ROOT, 'output', 'gallery');
  fs.mkdirSync(out, { recursive: true });
  for (const [format, list] of Object.entries(shots)) {
    const [, w, h] = FORMATS[format];
    const cols = format === 'landscape' ? 4 : 6, cw = format === 'landscape' ? 480 : 270, ch = Math.round((cw * h) / w);
    const html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:6px;padding:6px;font:14px sans-serif;color:#eee">` +
      list.map((s) => `<div><img src="data:image/png;base64,${s.png.toString('base64')}" width="${cw}" height="${ch}" style="display:block"><div style="padding:3px 0">${s.name}</div></div>`).join('') + '</body>';
    await page.setViewportSize({ width: cols * (cw + 6) + 6, height: 800 });
    await page.setContent(html);
    const file = path.join(out, `${format}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log('contact sheet ->', path.relative(ROOT, file));
  }
}
await browser.close();
for (const p of problems) console.log('FAIL ', p);
console.log(JSON.stringify({ ok: problems.length === 0, frames: Object.keys(thumbs).length, problems, maxDiff: Math.max(0, ...Object.values(diffs)) }));
process.exit(problems.length ? 1 : 0);
