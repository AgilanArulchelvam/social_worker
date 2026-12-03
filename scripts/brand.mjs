// Render the channel's brand images from visuals/brand/*.html into output/brand/:
//   avatar.png (1080 x 1080, profile picture for Instagram and YouTube)
//   banner.png (2560 x 1440, YouTube banner)
//   npm run brand
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = path.join(ROOT, 'output', 'brand');
const page = (name) => pathToFileURL(path.join(ROOT, 'visuals', 'brand', name)).href;

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
async function shot(url, w, h, file) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route(/^https?:/, (r) => r.abort());               // brand images use local files only
  await p.goto(url);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 20000 });
  if (errors.length) throw new Error(`${url}: ${errors.join('; ')}`);
  await p.locator('#root').screenshot({ path: file });
  await p.close();
  console.log('wrote', path.relative(ROOT, file));
}
const avatar = path.join(OUT, 'avatar.png');
await shot(page('avatar.html'), 1080, 1080, avatar);
await shot(page('banner.html') + '?badge=' + encodeURIComponent(pathToFileURL(avatar).href), 2560, 1440, path.join(OUT, 'banner.png'));
await browser.close();
