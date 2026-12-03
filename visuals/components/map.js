// SW.components.genericMap: an openly generic coastline in the atlas style (ARCHITECTURE.md §7a).
// Land in paper shade, water tinted teal with engraved offset lines, ink hairline coast, one river,
// a pin. It is seeded, so the same seed always draws the same coast. Real maps (Natural Earth,
// projections, borders) come in WP5; this one must never be presented as a real place.
(function () {
  const SW = window.SW;

  SW.components.genericMap = function (parent, opts) {
    const { w, h, seed, coastAt, pinAt } = opts;   // coastAt: fraction of w; pinAt: fraction of h
    const r = SW.rng(seed);
    const svg = SW.svg(w, h, parent, { class: 'sw-map' });
    const T = SW.tokens.colours;
    SW.hatch(svg, `water-hatch-${seed}`, T.teal, 9, 0, 1.2);
    SW.grainFilter(svg, `map-grain-${seed}`, seed, 0.1);

    // coastline: x as a function of y, sums of seeded sines plus a little noise
    const waves = [0, 1, 2].map((i) => ({ amp: w * [0.06, 0.03, 0.012][i], freq: [1.3, 3.1, 7.7][i], ph: r.range(0, 6.28) }));
    const coastX = (y) => w * coastAt + waves.reduce((s, k) => s + k.amp * Math.sin((y / h) * k.freq * Math.PI + k.ph), 0);
    const N = 70, pad = 40;
    const coast = [];
    for (let i = 0; i <= N; i++) {
      const y = -pad + ((h + 2 * pad) * i) / N;
      coast.push([coastX(y) + r.range(-4, 4), y]);
    }

    // water
    SW.el('rect', { x: 0, y: 0, width: w, height: h, fill: T.paper }, svg);
    SW.el('rect', { x: 0, y: 0, width: w, height: h, fill: T.teal, opacity: 0.16 }, svg);
    SW.el('rect', { x: 0, y: 0, width: w, height: h, fill: `url(#water-hatch-${seed})`, opacity: 0.22 }, svg);
    // engraved offset lines in the water, parallel to the coast, fading out to sea
    [14, 30, 50, 76].forEach((dx, i) => {
      SW.el('path', { d: SW.smooth(coast.map(([x, y]) => [x + dx, y]), false), fill: 'none',
        stroke: T.teal, 'stroke-width': 2, opacity: 0.55 - i * 0.12 }, svg);
    });
    // islands
    const islands = [];
    for (let k = 0; k < 3; k++) {
      const cy = r.range(0.15, 0.9) * h, cx = coastX(cy) + r.range(0.08, 0.2) * w, rad = r.range(10, 26);
      const pts = [];
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const q = rad * r.range(0.7, 1.25); pts.push([cx + Math.cos(a) * q * 1.4, cy + Math.sin(a) * q]); }
      islands.push(SW.el('path', { d: SW.smooth(pts, true), fill: T.paper_shade, stroke: T.ink, 'stroke-width': 2 }, svg));
    }

    // land
    const land = [[-pad, -pad], ...coast, [-pad, h + pad]];
    SW.el('path', { d: SW.smooth(coast, false) + ` L${-pad} ${h + pad} L${-pad} ${-pad} Z`, fill: T.paper_shade }, svg);
    // relief: soft contour lines inland
    for (let k = 1; k <= 3; k++) {
      SW.el('path', { d: SW.smooth(coast.map(([x, y]) => [x - k * w * 0.07 + Math.sin(y / 90 + k) * 18, y]), false),
        fill: 'none', stroke: T.slate, 'stroke-width': 1.2, opacity: 0.28, 'stroke-dasharray': '2 7' }, svg);
    }
    // graticule
    const g = SW.el('g', { stroke: T.slate, 'stroke-width': 1, opacity: 0.22 }, svg);
    for (let x = w * 0.1; x < w; x += w * 0.18) SW.el('line', { x1: x, y1: 0, x2: x + w * 0.02, y2: h }, g);
    for (let y = h * 0.12; y < h; y += h * 0.22) SW.el('line', { x1: 0, y1: y, x2: w, y2: y - h * 0.015 }, g);

    // the pin's place: just inland of the coast, where a river meets the sea
    const py = h * pinAt, px = coastX(py) - 26;
    const river = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      river.push([px * t + r.range(-14, 14) * (1 - t) * (i % 2 ? 1 : -1), py + (1 - t) * h * r.range(0.18, 0.3) * Math.sin(t * 3 + 1)]);
    }
    river[river.length - 1] = [coastX(py), py];
    SW.el('path', { d: SW.smooth(river, false), fill: 'none', stroke: T.teal, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.8 }, svg);
    // settlements: small ink dots, seeded, kept clear of the pin
    for (let k = 0; k < 9; k++) {
      const y = r.range(0.06, 0.94) * h, x = coastX(y) - r.range(0.04, 0.5) * w;
      if (Math.hypot(x - px, y - py) < 120 || x < 0) continue;
      SW.el('circle', { cx: x, cy: y, r: r.range(4, 7), fill: T.ink, opacity: 0.7 }, svg);
    }
    // the coast itself, on top
    SW.el('path', { d: SW.smooth(coast, false), fill: 'none', stroke: T.ink, 'stroke-width': 3 }, svg);
    // paper grain over everything in this layer
    SW.el('rect', { x: 0, y: 0, width: w, height: h, filter: `url(#map-grain-${seed})` }, svg);

    // pin: ink teardrop with a paper eye, plus a ring that pulses once
    const pin = SW.el('g', { class: 'pin' }, svg);
    const ring = SW.el('circle', { cx: px, cy: py, r: 16, fill: 'none', stroke: T.ink, 'stroke-width': 3 }, pin);
    const drop = SW.el('g', {}, pin);
    SW.el('ellipse', { cx: px, cy: py + 2, rx: 12, ry: 5, fill: T.ink, opacity: 0.25 }, drop);
    SW.el('path', { d: `M${px} ${py} C${px - 8} ${py - 22} ${px - 24} ${py - 34} ${px - 24} ${py - 52} A24 24 0 1 1 ${px + 24} ${py - 52} C${px + 24} ${py - 34} ${px + 8} ${py - 22} ${px} ${py} Z`,
      fill: T.ink }, drop);
    SW.el('circle', { cx: px, cy: py - 52, r: 9, fill: T.paper }, drop);

    return { svg, pin: { group: pin, drop, ring, x: px, y: py, headY: py - 52 }, coastX, land };
  };

  // Pin animation: drop in, then one pulse (never a loop).
  SW.components.genericMap.dropPin = function (tl, pin, at) {
    tl.fromTo(pin.drop, { y: -70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.in' }, at);
    tl.fromTo(pin.ring, { opacity: 0, scale: 1, transformOrigin: '50% 50%' },
      { opacity: 0.9, duration: 0.01 }, at + 0.45);
    tl.to(pin.ring, { scale: 3.2, opacity: 0, duration: 0.9, ease: 'power2.out', transformOrigin: '50% 50%' }, at + 0.46);
  };
})();
