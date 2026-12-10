// Render an episode format (WP7).
//   node scripts/render.mjs <episode-dir> <youtube|reel> --stills [t1,t2,...]   frames only (fast check)
//   node scripts/render.mjs <episode-dir> <youtube|reel> [--draft]              the video, with narration
// Reads <episode>/audio/<format>/timing.json (`sw voice align`), <episode>/storyboard/<format>.json
// (transitions, the closing hold) and <episode>/scenes/<format>.js (the scene builders). Writes
// output/renders/<episode>/<format>.mp4: HyperFrames renders the picture, ffmpeg adds the narration,
// loudness-normalised to -14 LUFS (two passes). Every render checks text size and the safe zone.
// The last line of output is a JSON summary.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [epArg, fmt] = process.argv.slice(2);
const args = process.argv.slice(4);
const opt = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : null);
const EP = path.resolve(ROOT, epArg || '');
const FORMATS = { youtube: ['landscape', 1920, 1080], reel: ['portrait', 1080, 1920], short: ['portrait', 1080, 1920] };
// a variant ("reel-r5", "youtube-look") renders like its base format
const baseFmt = /^(youtube|reel|short)-[a-z0-9]{1,12}$/.test(fmt || '') ? fmt.split('-')[0] : fmt;
if (!fs.existsSync(EP) || !FORMATS[baseFmt]) {
  console.error('usage: node scripts/render.mjs <episode-dir> <youtube|reel|short> [--stills t,...] [--draft]');
  process.exit(2);
}
const [format, W, H] = FORMATS[baseFmt];
const epId = path.basename(EP);
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const timing = read(path.join(EP, 'audio', fmt, 'timing.json'));
const board = read(path.join(EP, 'storyboard', `${fmt}.json`));
const style = read(path.join(ROOT, 'config', 'visual_style.json'));
const platform = read(path.join(ROOT, 'config', 'platforms.json')).formats[baseFmt];
const zone = platform.safe_zone;
// burned-in captions (sw/subtitles.py writes subtitles/<format>.ass): scene text must keep clear of
// the band they use, the bottom of the safe zone, two lines high
const cap = platform.subtitles === 'burned' ? platform.captions : null;
const capFile = path.join(EP, 'subtitles', `${fmt}.ass`);
const bandTop = cap ? H - (cap.bottom_px ?? zone.bottom + cap.lift_px) - Math.ceil(2 * cap.size_px * 1.22) - cap.box_px : H;
if (board.script_version !== timing.script) throw new Error(`storyboard is for script ${board.script_version}, narration for ${timing.script}`);
const ids = board.scenes.map((s) => s.id).join(',');
if (ids !== timing.scenes.map((s) => s.id).join(',')) throw new Error('storyboard scenes and timing scenes differ: run `sw voice align` again');

// the composition: narration length plus the last scene's hold
const hold = board.scenes[board.scenes.length - 1].hold_after || 0;
const duration = +(timing.duration + hold).toFixed(3);
const scenes = timing.scenes.map((s, i) => ({ ...s, transition: board.scenes[i].transition_in }));
const id = `${epId}-${fmt}`;
fs.mkdirSync(path.join(ROOT, 'visuals', 'episode'), { recursive: true });
fs.copyFileSync(path.join(EP, 'scenes', `${fmt}.js`), path.join(ROOT, 'visuals', 'episode', 'scenes.js'));
// the episode's images (scenes/assets, licences in scenes/assets/licences.json) are served from episode/assets/
const assetsDir = path.join(EP, 'scenes', 'assets');
fs.rmSync(path.join(ROOT, 'visuals', 'episode', 'assets'), { recursive: true, force: true });
if (fs.existsSync(assetsDir)) fs.cpSync(assetsDir, path.join(ROOT, 'visuals', 'episode', 'assets'), { recursive: true });
const tpl = fs.readFileSync(path.join(ROOT, 'visuals', 'render', 'template.html'), 'utf8');
const page = tpl.replaceAll('{{ID}}', id).replaceAll('{{W}}', W).replaceAll('{{H}}', H).replaceAll('{{DUR}}', duration)
  .replaceAll('{{FORMAT}}', format).replaceAll('{{TIMING}}', JSON.stringify({ duration, paragraphs: timing.paragraphs, scenes }));
fs.writeFileSync(path.join(ROOT, 'visuals', 'index.html'), page);

const OUT = path.join(ROOT, 'output', 'renders', epId);
fs.mkdirSync(OUT, { recursive: true });
const problems = [];

// ---- browser pass: build errors, text size and safe zone at every scene's middle and end; stills
const { chromium } = require('playwright');
const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: W, height: H } });
await pg.route(/^https?:/, (r) => r.abort());
const errors = [];
pg.on('pageerror', (e) => errors.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await pg.goto(pathToFileURL(path.join(ROOT, 'visuals', 'index.html')).href);
try {
  await pg.waitForFunction(() => window.__swReady === true, null, { timeout: 30000 });
} catch {
  problems.push(`did not build: ${errors.join('; ') || 'timeout'}`);
}
const stills = opt('--stills');
const checkTimes = scenes.flatMap((s) => [(s.start + s.end) / 2, Math.max(s.start, s.end - 0.3)]);
const shots = [];
if (!problems.length) {
  const times = stills ? stills.split(',').map(Number) : checkTimes;
  for (const t of times) {
    await pg.evaluate((t) => { window.__tl.seek(t, false); }, t);
    const texts = await pg.evaluate(() => {
      const visible = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (+s.opacity < 0.5 || s.visibility === 'hidden') return false; } return true; };
      return [...document.querySelectorAll('[data-text]')].filter(visible).map((e) => {
        const r = e.getBoundingClientRect();
        return { text: e.textContent, size: parseFloat(getComputedStyle(e).fontSize), l: r.left, t: r.top, r: r.right, b: r.bottom };
      });
    });
    for (const x of texts) {
      if (x.size < style.type_min_px[format]) problems.push(`${t.toFixed(1)} s: "${x.text}" is ${x.size}px`);
      if (x.l < zone.left - 1 || x.r > W - zone.right + 1 || x.t < zone.top - 1 || x.b > H - zone.bottom + 1) {
        problems.push(`${t.toFixed(1)} s: "${x.text}" is outside the safe zone (${Math.round(x.l)},${Math.round(x.t)})-(${Math.round(x.r)},${Math.round(x.b)})`);
      }
      if (cap && x.b > bandTop + 1 && x.t < H - (cap.bottom_px ?? zone.bottom)) {
        problems.push(`${t.toFixed(1)} s: "${x.text}" is under the captions (bottom ${Math.round(x.b)}, captions from ${bandTop})`);
      }
    }
    if (stills) {
      const file = path.join(OUT, `${fmt}-${t.toFixed(1)}s.png`);
      await pg.screenshot({ path: file });
      shots.push(path.relative(ROOT, file));
    }
  }
}
for (const e of errors) problems.push(e);
await browser.close();
const uniq = [...new Set(problems)];
if (stills || uniq.length) {
  for (const p of uniq) console.log('FAIL ', p);
  console.log(JSON.stringify({ ok: uniq.length === 0, stills: shots, duration }));
  process.exit(uniq.length ? 1 : 0);
}

// ---- picture (HyperFrames), then narration (ffmpeg)
const env = { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' };
// on Windows npx is npx.cmd, which Node runs only through a shell
const run = (cmd, a, o) => execFileSync(cmd, a, { cwd: ROOT, env, stdio: o?.capture ? 'pipe' : 'inherit', encoding: 'utf8', shell: process.platform === 'win32' && cmd === 'npx' });
const picture = path.join(OUT, `${fmt}-picture.mp4`);
const t0 = Date.now();
if (!(args.includes('--audio-only') && fs.existsSync(picture))) {   // --audio-only: keep the last picture
  run('npx', ['--no-install', 'hyperframes', 'check', 'visuals']);
  run('npx', ['--no-install', 'hyperframes', 'render', 'visuals', '-o', picture, '-q', args.includes('--draft') ? 'draft' : 'delivery', '--strict', '--quiet']);
}
const renderS = (Date.now() - t0) / 1000;

// a look sample (no takes in its timing): the picture alone is the result
if (!timing.takes || !timing.takes.length) {
  const final = path.join(OUT, `${fmt}.mp4`);
  run('ffmpeg', ['-loglevel', 'error', '-y', '-i', picture, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-map', '0:v', '-map', '1:a',
    '-c:v', 'copy', '-c:a', 'aac', '-t', String(duration), final]);
  console.log(JSON.stringify({ ok: true, video: path.relative(ROOT, final), duration, render_seconds: renderS, silent: true }));
  process.exit(0);
}

// narration: the takes end to end, padded to the video's length, loudness-normalised in two passes
const takes = timing.takes.map((t) => path.join(EP, 'audio', fmt, 'takes', t.file));
const inputs = takes.flatMap((f) => ['-i', f]);
const concat = takes.length > 1 ? `${takes.map((_, i) => `[${i}:a]`).join('')}concat=n=${takes.length}:v=0:a=1[n];[n]` : '[0:a]';
// light compression first: narration peaks would otherwise stop loudnorm reaching -14 under a -1.5 dB ceiling
const base = `${concat}aresample=48000,acompressor=threshold=0.05:ratio=3:attack=5:release=120:makeup=2`;
const loud = (inp, filter) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...inp, '-filter_complex', filter, '-f', 'null', '-'], { encoding: 'utf8' });
  const j = (r.stderr || '').match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!j) throw new Error('ffmpeg loudness measurement failed: ' + (r.stderr || '').slice(-400));
  return JSON.parse(j[0]);
};
const m = loud(inputs, `${base},loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json`);
const second = `${base},loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset},aresample=48000,apad=whole_dur=${duration}[a]`;
const final = path.join(OUT, `${fmt}.mp4`);
let audioGraph = second.replace(/\[(\d+):a\]/g, (_, i) => `[${+i + 1}:a]`);
let video = ['-map', '0:v', '-c:v', 'copy'];
if (cap) {   // burn the captions in: re-encode the picture once
  if (!fs.existsSync(capFile) || fs.statSync(capFile).mtimeMs < fs.statSync(path.join(EP, 'audio', fmt, 'timing.json')).mtimeMs) {
    throw new Error(`subtitles/${fmt}.ass is missing or older than the timing: run \`sw subtitles ${epId} --format ${fmt}\``);
  }
  // relative, forward-slash paths: ffmpeg's filter syntax breaks on a Windows drive colon
  const rel = (p) => path.relative(ROOT, path.resolve(ROOT, p)).split(path.sep).join('/');
  audioGraph = `[0:v]ass=filename='${rel(capFile)}':fontsdir='${rel(path.dirname(cap.font_file))}'[v];` + audioGraph;
  video = ['-map', '[v]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p'];
}
run('ffmpeg', ['-loglevel', 'error', '-y', '-i', picture, ...takes.flatMap((f) => ['-i', f]), '-filter_complex',
  audioGraph, ...video, '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-t', String(duration), final]);
// verify the loudness of what was written
const lufs = +loud(['-i', final], '[0:a]loudnorm=I=-14:print_format=json').input_i;
if (Math.abs(lufs + 14) > 1) problems.push(`loudness ${lufs} LUFS, not -14 ±1`);
for (const p of problems) console.log('FAIL ', p);
console.log(JSON.stringify({ ok: problems.length === 0, video: path.relative(ROOT, final), duration, lufs, render_seconds: renderS }));
process.exit(problems.length ? 1 : 0);
