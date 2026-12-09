// visuals/core: the small runtime every scene uses (ARCHITECTURE.md §8).
// Plain script (no modules) so HyperFrames can load it from any composition. Registers window.SW.
// Rules it enforces: no seconds in scenes (times come from cues), seeded randomness only,
// camera push-in capped by visual_style.json, type never below the minimum size.
(function () {
  const SW = (window.SW = window.SW || {});
  const NS = 'http://www.w3.org/2000/svg';

  // ---- seeded random (mulberry32): the same seed always gives the same sequence ----
  SW.rng = function (seed) {
    let a = seed >>> 0;
    const next = function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.range = (lo, hi) => lo + (hi - lo) * next();
    next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
    next.pick = (arr) => arr[Math.floor(next() * arr.length)];
    return next;
  };
  // A stable 32-bit seed from a string (FNV-1a), so seeds can be names: SW.seed('crowd-steps').
  SW.seed = function (str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  };

  // ---- elements ----
  // SW.el('rect', {x: 0, ...}, parent) for SVG; SW.html('div', {class: 'x'}, parent) for HTML.
  SW.el = function (tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  SW.html = function (tag, attrs, parent) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
    }
    if (parent) parent.appendChild(e);
    return e;
  };
  SW.svg = function (w, h, parent, attrs) {
    return SW.el('svg', Object.assign({ viewBox: `0 0 ${w} ${h}`, width: w, height: h }, attrs || {}), parent);
  };
  SW.path = (pts, close) =>
    pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + (close ? ' Z' : '');
  // A smooth closed/open path through points (Catmull-Rom to cubic Bézier).
  SW.smooth = function (pts, close) {
    const P = close ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + (close ? ' Z' : '');
  };

  // ---- cues: scenes never contain seconds; they ask for the time a word is spoken ----
  SW.cues = function (table) {
    return new Proxy(table, {
      get(t, name) {
        if (typeof name !== 'string' || name === 'toJSON' || name === 'then') return t[name];
        if (!(name in t)) throw new Error(`scene asked for cue "${name}", which the timing file does not have`);
        return t[name];
      },
    });
  };

  // ---- format context ----
  SW.context = function (format, dur) {
    const sizes = { landscape: [1920, 1080], portrait: [1080, 1920] };
    if (!sizes[format]) throw new Error(`unknown format ${format}`);
    const [w, h] = sizes[format];
    const minPx = SW.tokens.type_min_px[format];
    return { format, w, h, dur, minPx, portrait: format === 'portrait' };
  };

  // ---- camera ----
  // A slow push-in: scale from 1 to `scale` (capped at motion.max_push_in_scale) around (ox, oy).
  SW.pushIn = function (tl, el, { start, dur, scale, ox, oy, ease }) {
    const max = SW.tokens.motion.max_push_in_scale;
    const s = Math.min(scale == null ? max : scale, max);
    tl.fromTo(el, { scale: 1, transformOrigin: `${ox}px ${oy}px` },
      { scale: s, duration: dur, ease: ease || 'sine.inOut', transformOrigin: `${ox}px ${oy}px` }, start);
  };
  // Parallax: every layer moves by (dx, dy) times its depth (0 = fixed background, 1 = foreground).
  SW.parallax = function (tl, layers, { start, dur, dx, dy, ease }) {
    for (const { el, depth } of layers) {
      tl.fromTo(el, { x: 0, y: 0 }, { x: (dx || 0) * depth, y: (dy || 0) * depth, duration: dur, ease: ease || 'sine.inOut' }, start);
    }
  };

  // ---- annotation: draw a stroke on (red-ink circles, underlines, routes) ----
  SW.drawOn = function (tl, path, start, dur, ease) {
    tl.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', duration: dur, ease: ease || 'power2.inOut' }, start);
  };
  // A hand-drawn loop around (cx, cy): slightly irregular, overshooting its start like a pen would.
  SW.inkCircle = function (parent, cx, cy, rx, ry, seed, attrs) {
    const r = SW.rng(seed);
    const pts = [];
    const turns = 1.12, n = 28, a0 = r.range(-2.4, -1.8);
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * Math.PI * 2 * turns;
      const wob = 1 + r.range(-0.035, 0.035) + (i / n) * 0.06;
      pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
    }
    return SW.el('path', Object.assign({ d: SW.smooth(pts, false), fill: 'none', stroke: 'var(--signal-red)',
      'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, attrs || {}), parent);
  };

  // ---- type ----
  // Shrink a text element until it fits maxWidth, never below the format's minimum size.
  SW.fitText = function (el, maxWidth, minPx) {
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > maxWidth && size > minPx) { size -= 2; el.style.fontSize = size + 'px'; }
    if (el.scrollWidth > maxWidth) throw new Error(`"${el.textContent}" does not fit ${maxWidth}px at the minimum ${minPx}px`);
    return size;
  };
  // Check every text element in a root is at least the minimum size (scenes call this last).
  SW.assertTypeSizes = function (root, minPx) {
    for (const el of root.querySelectorAll('[data-text]')) {
      const s = parseFloat(getComputedStyle(el).fontSize);
      if (s < minPx) throw new Error(`text "${el.textContent}" is ${s}px, under the ${minPx}px minimum`);
    }
  };

  // ---- texture: paper grain and engraving hatch, both static and seeded ----
  SW.defs = function (svg) {
    return svg.querySelector('defs') || SW.el('defs', {}, svg);
  };
  SW.grainFilter = function (svg, id, seed, strength) {
    const f = SW.el('filter', { id, x: 0, y: 0, width: '100%', height: '100%' }, SW.defs(svg));
    SW.el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.85, numOctaves: 2, seed: seed % 1000, result: 'n' }, f);
    SW.el('feColorMatrix', { type: 'matrix', values: `0 0 0 0 0.11  0 0 0 0 0.1  0 0 0 0 0.1  0 0 0 ${strength || 0.09} 0` }, f);
    return f;
  };
  SW.hatch = function (svg, id, colour, gap, angle, width) {
    const p = SW.el('pattern', { id, width: gap, height: gap, patternUnits: 'userSpaceOnUse', patternTransform: `rotate(${angle || 45})` }, SW.defs(svg));
    SW.el('line', { x1: 0, y1: 0, x2: 0, y2: gap, stroke: colour, 'stroke-width': width || 1.5 }, p);
    return p;
  };

  // Load every font face before a scene measures text. document.fonts.ready alone only waits for
  // faces already in use, so text measured before its face is first used would get a fallback.
  SW.fontsReady = function () {
    return Promise.all([...document.fonts].map((f) => f.load().catch(() => null))).then(() => document.fonts.ready);
  };

  SW.components = SW.components || {};
})();
