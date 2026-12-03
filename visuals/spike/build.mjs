// Build the spike's two compositions from template.html + timing.json (what `sw render` will do
// for real episodes in WP7: the cue table is baked in, the scene never contains seconds).
//   node visuals/spike/build.mjs [landscape|portrait]   ->  visuals/index.html
// HyperFrames wants exactly one root composition per project, at <project>/index.html, so the
// file is written for one format at a time (git-ignored). Every path in it stays inside visuals/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FORMATS = { landscape: [1920, 1080], portrait: [1080, 1920] };

export function build(format, out) {
  if (!FORMATS[format]) throw new Error(`format must be one of ${Object.keys(FORMATS).join(', ')}`);
  const [w, h] = FORMATS[format];
  const timing = JSON.parse(fs.readFileSync(path.join(HERE, 'timing.json'), 'utf8'));
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8');
  const html = tpl
    .replaceAll('{{ID}}', `${timing.scene}-${format}`)
    .replaceAll('{{W}}', w).replaceAll('{{H}}', h)
    .replaceAll('{{DUR}}', timing.duration)
    .replaceAll('{{FORMAT}}', format)
    .replaceAll('{{TIMING}}', JSON.stringify({ duration: timing.duration, cues: timing.cues }));
  const file = out || path.join(HERE, '..', 'index.html');
  fs.writeFileSync(file, html);
  return { file, id: `${timing.scene}-${format}`, scene: timing.scene };
}

if (path.resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const { file } = build(process.argv[2] || 'landscape');
  console.log('wrote', path.relative(process.cwd(), file));
}
