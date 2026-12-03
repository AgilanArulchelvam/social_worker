// SW.components.indiaMap: India's states and union territories from Natural Earth (public domain),
// pre-projected by scripts/mapdata.py into visuals/data/india.js. Borders are drawn as administered;
// every disputed area involving India is hatched with a dashed edge, and `convention` is the line a
// scene shows on screen (decision D7). Water is tinted teal, neighbours sit in paper shade, India's
// states in paper with ink hairlines; a state "in focus" is filled teal (ARCHITECTURE.md §7a).
//
// SW.components.constituencyMesh: an openly illustrative subdivision of one state into
// constituency-like cells (seeded, so the same seed always draws the same lines). It is never the
// real constituency map, and scenes label it as illustrative.
(function () {
  const SW = window.SW;

  SW.components.indiaMap = function (parent, opts) {
    const D = SW.data && SW.data.india;
    if (!D) throw new Error('indiaMap needs visuals/data/india.js loaded first');
    const { x = 0, y = 0, scale = 1, id = 'india', water = true, neighbours = true } = opts || {};
    const T = SW.tokens.colours;
    const svg = parent.ownerSVGElement || parent;
    const [bw, bh] = D.box;
    SW.hatch(svg, `${id}-water`, T.teal, 10, 0, 1.1);
    SW.hatch(svg, `${id}-disputed`, T.slate, 7, 45, 1.4);
    const g = SW.el('g', { class: 'sw-india', transform: `translate(${x} ${y}) scale(${scale})` }, parent);
    if (water) {
      SW.el('rect', { x: -bw * 3, y: -bh * 3, width: bw * 7, height: bh * 7, fill: T.teal, opacity: 0.1 }, g);
      SW.el('rect', { x: -bw * 3, y: -bh * 3, width: bw * 7, height: bh * 7, fill: `url(#${id}-water)`, opacity: 0.16 }, g);
    }
    const hair = 1.4 / scale;   // hairlines stay hairlines whatever the scale
    if (neighbours) {
      const ng = SW.el('g', { class: 'neighbours' }, g);
      for (const d of Object.values(D.neighbours)) {
        SW.el('path', { d, fill: T.paper_shade, stroke: T.slate, 'stroke-width': hair, 'stroke-linejoin': 'round', opacity: 0.85 }, ng);
      }
    }
    const sg = SW.el('g', { class: 'states' }, g);
    const states = {};
    for (const [name, s] of Object.entries(D.states)) {
      states[name] = SW.el('path', { d: s.d, fill: T.paper, stroke: T.ink, 'stroke-width': hair, 'stroke-linejoin': 'round', 'data-state': name }, sg);
    }
    const dg = SW.el('g', { class: 'disputed' }, g);
    for (const a of D.disputed) {
      SW.el('path', { d: a.d, fill: `url(#${id}-disputed)`, opacity: 0.55 }, dg);
      SW.el('path', { d: a.d, fill: 'none', stroke: T.ink, 'stroke-width': hair * 1.3, 'stroke-dasharray': `${6 / scale} ${5 / scale}` }, dg);
    }
    const map = { g, states, box: [bw * scale, bh * scale], convention: D.convention, source: D.source };
    // where a state's label goes, in the parent's coordinates
    map.centroid = (name) => {
      const s = D.states[name];
      if (!s) throw new Error(`indiaMap: no state called "${name}"`);
      return { x: x + s.c[0] * scale, y: y + s.c[1] * scale };
    };
    map.state = (name) => {
      if (!states[name]) throw new Error(`indiaMap: no state called "${name}"`);
      return states[name];
    };
    // fill a state (the scene's focus) at `at`
    map.fill = (tl, name, at, colour, dur) => {
      tl.to(map.state(name), { attr: { fill: colour || T.teal }, duration: dur == null ? SW.tokens.motion.reveal_s : dur, ease: 'power1.inOut' }, at);
    };
    return map;
  };

  // Cells over one state's outline: a jittered hexagonal grid clipped to the state's path.
  SW.components.constituencyMesh = function (map, opts) {
    const { state, seed = 1, cell = 14, id = 'mesh', stroke } = opts || {};
    const T = SW.tokens.colours;
    const D = SW.data.india;
    const d = D.states[state] && D.states[state].d;
    if (!d) throw new Error(`constituencyMesh: no state called "${state}"`);
    const svg = map.g.ownerSVGElement;
    const clip = SW.el('clipPath', { id: `${id}-clip` }, SW.defs(svg));
    SW.el('path', { d }, clip);
    const probe = SW.el('path', { d }, map.g);
    const bb = probe.getBBox();
    probe.remove();
    const layer = (s) => {
      const r = SW.rng(s);
      const h = cell * Math.sqrt(3) / 2;
      const pts = {};
      const key = (i, j) => i + ',' + j;
      for (let j = -1; j * h <= bb.height + h; j++) {
        for (let i = -1; i * cell <= bb.width + cell; i++) {
          pts[key(i, j)] = [bb.x + i * cell + (j % 2 ? cell / 2 : 0) + r.range(-cell * 0.28, cell * 0.28),
                            bb.y + j * h + r.range(-h * 0.28, h * 0.28)];
        }
      }
      // edges of the triangulated lattice, keeping about half so cells read as irregular regions
      let path = '';
      for (let j = -1; j * h <= bb.height; j++) {
        for (let i = -1; i * cell <= bb.width; i++) {
          const a = pts[key(i, j)];
          const nbrs = [pts[key(i + 1, j)], pts[key(i + (j % 2 ? 1 : 0), j + 1)]];
          for (const b of nbrs) {
            if (!b || r() < 0.42) continue;
            path += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
          }
        }
      }
      return path;
    };
    const g = SW.el('g', { 'clip-path': `url(#${id}-clip)`, class: 'sw-mesh' }, map.g);
    const w = 1.2 / (map.box[0] / D.box[0]);
    const a = SW.el('path', { d: layer(seed), fill: 'none', stroke: stroke || T.slate, 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0.75 }, g);
    const b = SW.el('path', { d: layer(seed + 7919), fill: 'none', stroke: stroke || T.slate, 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0 }, g);
    return {
      g, a, b,
      draw: (tl, at, dur) => tl.fromTo(a, { opacity: 0 }, { opacity: 0.75, duration: dur || SW.tokens.motion.reveal_s }, at),
      // redraw the boundaries: the old lines fade as new ones appear (the state's outline never moves)
      redraw: (tl, at, dur) => {
        const t = dur || SW.tokens.motion.transition_s;
        tl.to(a, { opacity: 0, duration: t, ease: 'power1.inOut' }, at);
        tl.to(b, { opacity: 0.75, duration: t, ease: 'power1.inOut' }, at);
      },
    };
  };
})();
