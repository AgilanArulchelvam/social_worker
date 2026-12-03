// WP1b: render the visual spike in both ratios and make a contact sheet for each.
//   npm run spike            ->  output/spike/spike-01-<format>.mp4 and spike-01-<format>-sheet.png
//   npm run spike -- --draft     (faster, lower quality)
// Telemetry and update checks are off: renders use only local files (ARCHITECTURE.md §8).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, FORMATS } from '../visuals/spike/build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'output', 'spike');
const SHEET_TIMES = [0.9, 2.6, 3.6, 5.6, 7.9, 9.6];   // seconds: one frame per beat of the scene
const draft = process.argv.includes('--draft');
const env = { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' };
const win = process.platform === 'win32';
const run = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, env, stdio: 'inherit', shell: win });

fs.mkdirSync(OUT, { recursive: true });
for (const [format, [w, h]] of Object.entries(FORMATS)) {
  build(format);                                     // writes visuals/index.html for this format
  const mp4 = path.join(OUT, `spike-01-${format}.mp4`);
  // HyperFrames' own gate: lint, runtime errors, missing assets, contrast, layout
  run('npx', ['--no-install', 'hyperframes', 'check', 'visuals']);
  const started = Date.now();
  run('npx', ['--no-install', 'hyperframes', 'render', 'visuals',
    '-o', mp4, '-q', draft ? 'draft' : 'delivery', '--strict', '--quiet']);
  console.log(`${format}: rendered in ${((Date.now() - started) / 1000).toFixed(1)} s -> ${path.relative(ROOT, mp4)}`);

  // contact sheet with timestamps: a 3 x 2 grid (landscape) or six frames in a row (portrait)
  const tw = format === 'landscape' ? 640 : 360;
  const inputs = SHEET_TIMES.flatMap((t) => ['-ss', String(t), '-i', mp4]);
  const label = (i) => `[${i}:v]scale=${tw}:-1,drawtext=text='${SHEET_TIMES[i].toFixed(1)} s':x=12:y=12:fontsize=${Math.round(tw / 20)}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6[f${i}]`;
  const cells = SHEET_TIMES.map((_, i) => `[f${i}]`).join('');
  const th = Math.round((tw * h) / w);
  const layout = format === 'landscape'
    ? `0_0|${tw}_0|${2 * tw}_0|0_${th}|${tw}_${th}|${2 * tw}_${th}`
    : `0_0|${tw}_0|${2 * tw}_0|${3 * tw}_0|${4 * tw}_0|${5 * tw}_0`;
  const filter = SHEET_TIMES.map((_, i) => label(i)).join(';') + `;${cells}xstack=inputs=6:layout=${layout}:fill=black`;
  const sheet = path.join(OUT, `spike-01-${format}-sheet.png`);
  run('ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', filter, '-frames:v', '1', sheet]);
  console.log(`${format}: contact sheet -> ${path.relative(ROOT, sheet)}`);
}
