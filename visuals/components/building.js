// SW.components.civicBuilding: a generic civic façade (steps, podium, columns, pediment, dome),
// drawn as ink line art with engraving hatch for shade. Configurable (columns, dome) and drawn in
// its own 1000 x 820 box; the scene scales and places it. A real building gets its own façade
// drawn from recorded references (ARCHITECTURE.md §7b); this one is openly generic.
(function () {
  const SW = window.SW;
  const W = 1000, H = 820;

  SW.components.civicBuilding = function (parent, opts) {
    const { columns = 6, dome = true, id = 'bldg' } = opts || {};
    const T = SW.tokens.colours;
    const svg = parent.ownerSVGElement || parent;
    SW.hatch(svg, `${id}-shade`, T.slate, 7, 45, 1.6);
    SW.hatch(svg, `${id}-shade-dense`, T.ink, 5, 45, 1.4);
    const g = SW.el('g', { class: 'sw-building' }, parent);
    const line = { stroke: T.ink, 'stroke-width': 3, 'stroke-linejoin': 'round' };
    const rect = (x, y, w, h, fill, extra) => SW.el('rect', Object.assign({ x, y, width: w, height: h, fill }, line, extra || {}), g);
    const shade = (x, y, w, h, dense) => SW.el('rect', { x, y, width: w, height: h, fill: `url(#${id}-shade${dense ? '-dense' : ''})`, opacity: dense ? 0.5 : 0.7 }, g);

    // dome, drum and lantern (drawn first; the pediment overlaps the drum's foot)
    if (dome) {
      rect(475, 0, 50, 46, T.paper);
      SW.el('path', Object.assign({ d: 'M462 46 L538 46 L530 60 L470 60 Z', fill: T.paper_shade }, line), g);
      SW.el('path', Object.assign({ d: 'M372 168 C372 82 432 60 500 60 C568 60 628 82 628 168 Z', fill: T.paper_shade }, line), g);
      SW.el('path', { d: 'M540 66 C596 84 622 120 626 166 L572 166 C570 124 560 92 540 66 Z', fill: `url(#${id}-shade)`, opacity: 0.8 }, g);
      for (const x of [430, 466, 500, 534, 570]) SW.el('path', { d: `M${x} ${x === 500 ? 60 : 72} Q${500 + (x - 500) * 1.25} 120 ${500 + (x - 500) * 1.3} 166`, fill: 'none', stroke: T.ink, 'stroke-width': 1.6, opacity: 0.6 }, g);
      rect(388, 166, 224, 74, T.paper);
      for (let i = 0; i < 6; i++) rect(406 + i * 34, 184, 18, 40, T.slate, { 'stroke-width': 2, rx: 9 });
      shade(560, 168, 50, 70);
    }
    // pediment and entablature
    SW.el('path', Object.assign({ d: 'M140 300 L500 206 L860 300 Z', fill: T.paper }, line), g);
    SW.el('path', { d: 'M196 288 L500 222 L804 288 Z', fill: 'none', stroke: T.ink, 'stroke-width': 1.8 }, g);
    SW.el('circle', Object.assign({ cx: 500, cy: 262, r: 15, fill: T.paper_shade }, line, { 'stroke-width': 2 }), g);
    rect(130, 300, 740, 22, T.paper);
    rect(148, 322, 704, 34, T.paper);
    for (let x = 166; x < 840; x += 26) SW.el('line', { x1: x, y1: 328, x2: x, y2: 350, stroke: T.ink, 'stroke-width': 1.5, opacity: 0.55 }, g);
    shade(148, 356, 704, 14, true);

    // the colonnade: wall behind, openings, columns in front
    rect(172, 356, 656, 254, T.paper_shade);
    const n = columns, x0 = 196, x1 = 804, cw = 46;
    const gap = (x1 - x0 - cw) / (n - 1);
    const centres = [...Array(n)].map((_, i) => x0 + cw / 2 + i * gap);
    const mid = Math.floor((n - 1) / 2);
    for (let i = 0; i < n - 1; i++) {
      const cx = (centres[i] + centres[i + 1]) / 2;
      if (i === mid) { rect(cx - 34, 452, 68, 158, T.night); SW.el('path', Object.assign({ d: `M${cx - 34} 452 A34 34 0 0 1 ${cx + 34} 452`, fill: T.night }, line), g); }
      else { rect(cx - 20, 412, 40, 120, T.slate, { 'stroke-width': 2 }); SW.el('line', { x1: cx, y1: 412, x2: cx, y2: 532, stroke: T.paper_shade, 'stroke-width': 2 }, g); }
    }
    shade(172, 370, 656, 26);
    for (const cx of centres) {
      rect(cx - cw / 2 - 6, 362, cw + 12, 12, T.paper, { 'stroke-width': 2 });
      rect(cx - cw / 2, 374, cw, 226, T.paper, { 'stroke-width': 2.5 });
      shade(cx + 6, 375, cw / 2 - 7, 224);
      for (const fx of [-12, 0]) SW.el('line', { x1: cx + fx, y1: 380, x2: cx + fx, y2: 594, stroke: T.ink, 'stroke-width': 1.3, opacity: 0.55 }, g);
      rect(cx - cw / 2 - 6, 598, cw + 12, 12, T.paper, { 'stroke-width': 2 });
    }
    // podium and steps
    rect(120, 610, 760, 40, T.paper);
    shade(120, 640, 760, 10, true);
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const sw = 780 + i * 44;
      rect(500 - sw / 2, 650 + i * 28, sw, 28, i % 2 ? T.paper : T.paper_shade, { 'stroke-width': 2.2 });
    }
    return { g, width: W, height: H, door: { x: centres[mid] + gap / 2, y: 610 }, stepsTop: 650, ground: H };
  };
})();
