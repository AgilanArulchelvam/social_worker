// Builds scenes/<format>.js for the six portrait formats from scenes/portrait.js (render.mjs loads one file per format).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)), src = fs.readFileSync(path.join(dir, 'portrait.js'), 'utf8');
for (const f of ['reel', 'reel-r2', 'reel-r3', 'short', 'short-s2', 'short-s3'])
  fs.writeFileSync(path.join(dir, f + '.js'), `// GENERATED from scenes/portrait.js by build-portrait.mjs: edit portrait.js, not this file.\nwindow.SW_FMT = '${f}';\n` + src);
console.log('built 6');
