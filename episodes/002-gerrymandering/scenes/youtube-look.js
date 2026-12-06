// Look samples for 002-gerrymandering (storyboard/youtube-look.json): three silent scenes in the
// "hybrid documentary" direction the creator chose in their review of the v1 draft (6 Dec 2026):
// 2D and 2.5D animation, the review's palette (Midnight, Paper, Terracotta, Ochre), dark and light
// scenes alternating, kinetic type, and something always moving. Scoped to this sample until the
// look is approved; nothing here changes config/visual_style.json.
//
// Facts on screen: C18 (Karnataka 28 -> 42, Uttar Pradesh 80 -> 120, gap 52 -> 78, Siddaramaiah via
// The News Minute), C20 (+50% for every state), C21 (shares frozen until 2051). 80/28 and 120/42
// are the same ratio (2.86), plain arithmetic on C18. The 50-voter grid is an illustration: imagined
// voters and districts, and every number it shows is counted from the grid and asserted below.
(function () {
  const SW = window.SW, C = SW.components;
  const P = { mid: '#101E27', mid2: '#1A2E3A', mid3: '#27404F', paper: '#E8DFCC', paper2: '#DCD0B8', terra: '#C85C43', ochre: '#D1A957', ochreInk: '#7E611A', ink: '#101E27', mute: '#8FA0AA' };
  const FONT = { display: 'var(--font-display)', text: 'var(--font-text)', data: 'var(--font-data)' };

  // ---- helpers -------------------------------------------------------------------------------
  const box = (parent, css) => { const e = SW.html('div', {}, parent); Object.assign(e.style, { position: 'absolute' }, css || {}); return e; };
  // kinetic text: words rise in one after another, and leave the same way
  function kin(tl, layer, text, o, a, b) {
    const e = SW.html('div', { 'data-text': '' }, layer);
    Object.assign(e.style, { position: 'absolute', left: o.left + 'px', top: o.top + 'px', width: (o.width || 634) + 'px',
      fontFamily: FONT[o.font || 'display'], fontWeight: o.weight || (o.font === 'data' ? 600 : 650), fontSize: Math.max(44, o.size || 64) + 'px',
      lineHeight: 1.1, color: o.colour || P.paper, textAlign: o.align || 'left', letterSpacing: o.track || (o.font === 'data' ? '0.04em' : '-0.015em'),
      perspective: '600px', textTransform: o.upper ? 'uppercase' : 'none' });
    const words = text.split(' ').map((w, i, arr) => {
      const s = SW.html('span', { text: w + (i < arr.length - 1 ? ' ' : '') }, e);
      Object.assign(s.style, { display: 'inline-block', transformOrigin: '50% 100%' });
      if (o.hi && o.hi.includes(w)) s.style.color = o.hiColour || P.ochre;
      return s;
    });
    tl.fromTo(e, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, immediateRender: true }, a);
    tl.fromTo(words, { opacity: 0, yPercent: 90, rotationX: -80 }, { opacity: 1, yPercent: 0, rotationX: 0, duration: 0.6, stagger: o.stagger || 0.08, ease: 'power3.out', immediateRender: true }, a);
    if (b != null) {
      tl.to(words, { opacity: 0, yPercent: -50, duration: 0.3, stagger: 0.03, ease: 'power2.in' }, b - 0.45);
      tl.set(e, { autoAlpha: 0 }, b);
    }
    return e;
  }
  // a number that runs from one value to another
  function counter(tl, layer, o, from, to, at, dur) {
    const e = SW.html('div', { 'data-text': '', text: String(from) }, layer);
    Object.assign(e.style, { position: 'absolute', left: o.left + 'px', top: o.top + 'px', width: (o.width || 300) + 'px', textAlign: o.align || 'left',
      fontFamily: FONT.data, fontWeight: 600, fontSize: (o.size || 52) + 'px', lineHeight: 1, color: o.colour || P.paper, fontVariantNumeric: 'tabular-nums' });
    const st = { v: from };
    const fmt = (v) => (o.decimals ? v.toFixed(o.decimals) : String(Math.round(v)));
    e.textContent = fmt(from);
    tl.fromTo(st, { v: from }, { v: to, duration: dur || 1.6, ease: 'power2.out', onUpdate: () => { e.textContent = fmt(st.v); } }, at);
    return e;
  }
  const appear = (tl, el, a, b, from) => {
    tl.fromTo(el, Object.assign({ autoAlpha: 0, y: 24 }, from || {}), { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: 'power3.out', immediateRender: true }, a);
    if (b != null) tl.to(el, { autoAlpha: 0, duration: 0.35 }, b - 0.4);
    return el;
  };
  // ambient particles: a slow parallax field so a frame is never still
  function field(tl, layer, t, colour, n, seed, speed) {
    const r = SW.rng(seed);
    const holder = box(layer, { left: '-200px', top: '-100px', width: '2320px', height: '1280px' });
    const svg = SW.svg(2320, 1280, holder);
    for (let i = 0; i < n; i++) SW.el('circle', { cx: r.range(0, 2320), cy: r.range(0, 1280), r: r.range(1.5, 4.5), fill: colour, opacity: r.range(0.08, 0.3) }, svg);
    tl.fromTo(holder, { x: 0, y: 0 }, { x: -120 * speed, y: -30 * speed, duration: t.end - t.start, ease: 'none', immediateRender: true }, t.start);
    return holder;
  }

  // ---- the 50 voters: 10 x 5, ochre in the six western columns (30), terracotta in the east (20)
  const COLS = 10, ROWS = 5;
  const party = (c) => (c < 6 ? 'A' : 'B');
  const PLANS = {
    // cracking (ochre draws): one row each, 6 ochre and 4 terracotta in every district
    crack: (c, r) => r,
    // packing (terracotta draws): ochre packed into two districts; terracotta wins the other three
    pack: (c, r) => (c < 2 ? 0 : c < 4 ? 1 : c === 9 ? 4 : r < 2 ? 2 : r < 4 ? 3 : 4),
  };
  function tally(plan) {
    const d = [0, 1, 2, 3, 4].map(() => ({ A: 0, B: 0 }));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) d[PLANS[plan](c, r)][party(c)]++;
    return d.map((x) => ({ ...x, win: x.A > x.B ? 'A' : 'B' }));
  }
  const CRACK = tally('crack'), PACK = tally('pack');
  const seats = (d, p) => d.filter((x) => x.win === p).length;
  // the numbers the scenes print, checked so a wrong one can never render
  const must = (ok, msg) => { if (!ok) throw new Error('youtube-look: ' + msg); };
  must(CRACK.every((x) => x.A === 6 && x.B === 4), 'cracking is not 6-4 everywhere');
  must(PACK.map((x) => `${x.A}-${x.B}`).join(' ') === '10-0 10-0 4-6 4-6 2-8', 'packing is not 10-0 10-0 4-6 4-6 2-8');
  must(seats(CRACK, 'A') === 5 && seats(PACK, 'B') === 3, 'seat totals');

  // draws the grid into `svg` at (x, y); returns dots, district tints and boundary paths per plan
  function grid(svg, { x, y, cell, plans, dotR }) {
    const g = SW.el('g', { transform: `translate(${x} ${y})` }, svg);
    const tints = {}, lines = {};
    for (const plan of plans) {
      const tg = SW.el('g', { opacity: 1 }, g);
      tints[plan] = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        tints[plan].push({ d: PLANS[plan](c, r), el: SW.el('rect', { x: c * cell + 2, y: r * cell + 2, width: cell - 4, height: cell - 4, rx: 6, fill: P.paper, opacity: 0 }, tg) });
      }
    }
    const dg = SW.el('g', {}, g);
    const dots = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cx = c * cell + cell / 2, cy = r * cell + cell / 2;
      const dgp = SW.el('g', { transform: `translate(${cx} ${cy})` }, dg);
      const shadow = SW.el('ellipse', { cx: 3, cy: dotR * 0.9, rx: dotR * 0.95, ry: dotR * 0.38, fill: '#000', opacity: 0.18 }, dgp);
      const body = SW.el('circle', { r: dotR, fill: P.paper }, dgp);
      const shine = SW.el('circle', { cx: -dotR * 0.32, cy: -dotR * 0.32, r: dotR * 0.3, fill: '#fff', opacity: 0.35 }, dgp);
      dots.push({ c, r, p: party(c), g: dgp, body, shadow, shine });
    }
    for (const plan of plans) {
      lines[plan] = [0, 1, 2, 3, 4].map((d) => {
        let s = '';
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          if (PLANS[plan](c, r) !== d) continue;
          const same = (cc, rr) => cc >= 0 && rr >= 0 && cc < COLS && rr < ROWS && PLANS[plan](cc, rr) === d;
          const X = c * cell, Y = r * cell;
          if (!same(c, r - 1)) s += `M${X} ${Y}H${X + cell}`;
          if (!same(c + 1, r)) s += `M${X + cell} ${Y}V${Y + cell}`;
          if (!same(c, r + 1)) s += `M${X + cell} ${Y + cell}H${X}`;
          if (!same(c - 1, r)) s += `M${X} ${Y + cell}V${Y}`;
        }
        return SW.el('path', { d: s, fill: 'none', stroke: P.ink, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0 }, g);
      });
    }
    return { g, dots, tints, lines };
  }
  const colourOf = (p) => (p === 'A' ? P.ochre : P.terra);
  const drawLine = (tl, path, at, dur, colour) => {
    tl.set(path, { opacity: 1, attr: { stroke: colour } }, at);
    tl.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', duration: dur, ease: 'power2.inOut', immediateRender: false }, at);
  };
  const tint = (tl, G, plan, d, at, colour, op) => {
    const cells = G.tints[plan].filter((x) => x.d === d).map((x) => x.el);
    tl.fromTo(cells, { opacity: 0, attr: { fill: colour } }, { opacity: op, duration: 0.5, stagger: 0.02, ease: 'power1.out', immediateRender: false }, at);
  };

  // ================================================================================================
  // A. Opening (15 s, dark): same voters, two maps, two winners -> the question
  SW.SCENES.a_opening = function (tl, ctx, layer, t) {
    const s = t.start;
    box(layer, { inset: 0, background: `radial-gradient(ellipse at 40% 45%, ${P.mid3} 0%, ${P.mid} 62%, #0a141a 100%)` });
    field(tl, layer, t, P.paper, 90, SW.seed('a-far'), 0.6);
    field(tl, layer, t, P.ochre, 26, SW.seed('a-near'), 1.6);
    const cam = box(layer, { inset: 0 });
    tl.fromTo(cam, { scale: 1 }, { scale: 1.07, duration: t.end - s, ease: 'none', transformOrigin: '50% 50%', immediateRender: true }, s);
    const CELL = 64, GW = CELL * COLS, GH = CELL * ROWS;
    const stage = box(cam, { left: '150px', top: '330px', width: GW + 80 + 'px', height: GH + 80 + 'px' });
    const svg = SW.svg(GW + 80, GH + 80, stage);
    const G = grid(svg, { x: 40, y: 40, cell: CELL, plans: ['crack', 'pack'], dotR: 20 });
    G.dots.forEach((d) => { d.body.setAttribute('fill', P.paper); });
    Object.values(G.lines).flat().forEach((l) => l.setAttribute('stroke-width', 5));
    // voters fly in from all sides
    const r = SW.rng(SW.seed('a-fly'));
    G.dots.forEach((d, i) => {
      tl.from(d.g, { x: `+=${r.range(-700, 900)}`, y: `+=${r.range(-500, 500)}`, scale: 0, opacity: 0, duration: 1.1, ease: 'expo.out' }, s + 0.15 + r.range(0, 0.9));
    });
    // they take their colours, west to east
    G.dots.forEach((d) => tl.to(d.body, { attr: { fill: colourOf(d.p) }, duration: 0.3 }, s + 1.9 + d.c * 0.06));
    kin(tl, layer, '50 voters.', { left: 150, top: 150, width: 800, size: 88 }, s + 0.4, s + 3.3);
    kin(tl, layer, '30 ochre · 20 terracotta', { left: 150, top: 250, width: 900, size: 48, font: 'data', colour: P.mute, hi: ['30', 'ochre'], hiColour: P.ochre }, s + 2.0, s + 3.3);
    // map one: rows (cracking)
    kin(tl, layer, 'Draw the lines one way…', { left: 150, top: 150, width: 1000, size: 72 }, s + 3.3, s + 6.6);
    G.lines.crack.forEach((l, i) => drawLine(tl, l, s + 3.5 + i * 0.12, 0.7, P.paper));
    [0, 1, 2, 3, 4].forEach((d) => tint(tl, G, 'crack', d, s + 4.2 + d * 0.1, P.ochre, 0.26));
    // the scoreboard
    const board = box(cam, { left: '1080px', top: '380px', width: '640px', height: '300px' });
    appear(tl, board, s + 3.8, s + 9.6, { x: 60, y: 0 });
    const row = (top, colour, label) => {
      const chip = box(board, { left: '0px', top: top + 10 + 'px', width: '36px', height: '36px', borderRadius: '50%', background: colour });
      const n = SW.html('div', { 'data-text': '', text: label }, board);
      Object.assign(n.style, { position: 'absolute', left: '60px', top: top + 'px', fontFamily: FONT.text, fontWeight: 600, fontSize: '48px', color: P.paper });
      return chip;
    };
    row(40, P.ochre, 'Ochre');
    row(160, P.terra, 'Terracotta');
    const seatsLabel = SW.html('div', { 'data-text': '', text: 'SEATS' }, board);
    Object.assign(seatsLabel.style, { position: 'absolute', left: '440px', top: '-50px', width: '160px', textAlign: 'right', fontFamily: FONT.data, fontSize: '44px', color: P.mute, letterSpacing: '0.08em' });
    const cA = counter(tl, board, { left: 440, top: 30, width: 160, align: 'right', size: 72, colour: P.ochre }, 0, 5, s + 4.3, 1.2);
    const cB = counter(tl, board, { left: 440, top: 150, width: 160, align: 'right', size: 72, colour: P.terra }, 0, 0, s + 4.3, 0.1);
    // map two: same voters, new lines (packing)
    kin(tl, layer, '…or another.', { left: 150, top: 150, width: 1000, size: 72 }, s + 6.6, s + 9.6);
    tl.to(G.lines.crack, { opacity: 0, duration: 0.4 }, s + 6.5);
    G.tints.crack.forEach((x) => tl.to(x.el, { opacity: 0, duration: 0.4 }, s + 6.5));
    G.lines.pack.forEach((l, i) => drawLine(tl, l, s + 6.8 + i * 0.15, 0.8, P.paper));
    PACK.forEach((x, d) => tint(tl, G, 'pack', d, s + 7.4 + d * 0.12, colourOf(x.win), 0.3));
    G.dots.filter((d) => d.p === 'A' && d.c < 4).forEach((d, i) => tl.to(d.g, { scale: 0.82, duration: 0.25, yoyo: true, repeat: 1, transformOrigin: '50% 50%' }, s + 7.3 + i * 0.015));
    // the counters run again: rebuild them as fresh tweens on the same elements
    const st = { a: 5, b: 0 };
    tl.to(st, { a: seats(PACK, 'A'), b: seats(PACK, 'B'), duration: 1.0, ease: 'power2.out',
      onUpdate: () => { cA.textContent = String(Math.round(st.a)); cB.textContent = String(Math.round(st.b)); } }, s + 7.9);
    tl.fromTo([cA, cB], { scale: 1 }, { scale: 1.25, duration: 0.2, yoyo: true, repeat: 1, immediateRender: false }, s + 8.4);
    kin(tl, layer, 'Same votes. Different winner.', { left: 150, top: 900, width: 1400, size: 52, colour: P.paper, hi: ['Different', 'winner.'] }, s + 8.2, s + 9.6);
    // the grid lays down into a floor; the question arrives out of the depth
    tl.to(stage, { rotationX: 62, rotationZ: -8, y: 230, x: 330, scale: 1.05, transformPerspective: 1400, transformOrigin: '50% 50%', duration: 2.2, ease: 'power3.inOut' }, s + 9.6);
    const q = kin(tl, cam, 'Who draws the line?', { left: 180, top: 230, width: 1560, size: 120, align: 'center', hi: ['line?'] }, s + 10.4, null);
    tl.from(q, { scale: 1.6, duration: 1.4, ease: 'expo.out', transformOrigin: '50% 50%' }, s + 10.4);
    const ul = box(cam, { left: '1225px', top: '378px', width: '255px', height: '10px', background: P.ochre, borderRadius: '5px', transformOrigin: '0 50%' });
    tl.fromTo(ul, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'power3.out', immediateRender: true }, s + 11.6);
    const word = kin(tl, cam, 'GERRYMANDERING', { left: 180, top: 430, width: 1560, size: 56, font: 'data', align: 'center', colour: P.mute }, s + 12.2, null);
    tl.fromTo(word, { letterSpacing: '0.7em' }, { letterSpacing: '0.24em', duration: 2.6, ease: 'power3.out', immediateRender: false }, s + 12.2);
    kin(tl, layer, 'Illustration: imagined voters', { left: 110, top: 960, width: 900, size: 44, font: 'text', weight: 500, colour: P.mute }, s + 0.6, s + 8.0);
  };

  // ================================================================================================
  // B. Packing vs cracking (30 s, light): the same 50 voters, two maps side by side
  SW.SCENES.b_packing_cracking = function (tl, ctx, layer, t) {
    const s = t.start;
    box(layer, { inset: 0, background: `linear-gradient(180deg, ${P.paper} 0%, ${P.paper2} 100%)` });
    field(tl, layer, t, P.ink, 70, SW.seed('b-far'), 0.5);
    const svgBg = SW.svg(1920, 1080, box(layer, { inset: 0 }));
    const divider = SW.el('path', { d: 'M960 230 V900', stroke: P.ink, 'stroke-width': 3, opacity: 0.35 }, svgBg);
    tl.fromTo(divider, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.0, ease: 'power2.inOut', immediateRender: true }, s + 0.3);
    kin(tl, layer, 'Same 50 voters. Two maps.', { left: 96, top: 80, width: 1728, size: 72, align: 'center', colour: P.ink, hi: ['Two', 'maps.'], hiColour: P.terra }, s + 0.4, s + 3.6);

    const CELL = 64;
    const panels = [
      { plan: 'crack', x: 96, title: 'Cracking', sub: 'Ochre splits terracotta', tal: CRACK, drawer: 'A', from: 4.4, step: 1.15 },
      { plan: 'pack', x: 984, title: 'Packing', sub: 'Terracotta packs ochre', tal: PACK, drawer: 'B', from: 11.0, step: 1.3 },
    ];
    panels.forEach((pn, k) => {
      const wrap = box(layer, { left: pn.x + 'px', top: '230px', width: '840px', height: '400px' });
      const svg = SW.svg(840, 400, wrap);
      const G = grid(svg, { x: 100, y: 40, cell: CELL, plans: [pn.plan], dotR: 21 });
      // a gentle, constant 2.5D sway: each panel turns towards the centre
      tl.fromTo(wrap, { rotationY: k ? -9 : 9, transformPerspective: 1600 }, { rotationY: k ? 4 : -4, duration: t.end - s, ease: 'sine.inOut', immediateRender: true }, s);
      // voters pop in from the centre outwards, then take their colours
      G.dots.forEach((d) => {
        const dist = Math.hypot(d.c - 4.5, d.r - 2);
        tl.from(d.g, { scale: 0, opacity: 0, duration: 0.5, ease: 'back.out(2.4)' }, s + 0.6 + dist * 0.12);
        tl.to(d.body, { attr: { fill: colourOf(d.p) }, duration: 0.3 }, s + 1.8 + dist * 0.05);
      });
      kin(tl, layer, pn.title.toUpperCase(), { left: pn.x + 100, top: 80, width: 640, size: 72, colour: pn.drawer === 'A' ? P.ochreInk : P.terra, track: '0.06em' }, s + 3.8, null);
      kin(tl, layer, pn.sub, { left: pn.x + 100, top: 170, width: 700, size: 44, font: 'text', weight: 600, colour: P.ink }, s + 4.0, null);
      // per-district results: a row of five columns under the grid
      pn.tal.forEach((x, d) => {
        const at = s + pn.from + d * pn.step;
        drawLine(tl, G.lines[pn.plan][d], at, 0.6, P.ink);
        tint(tl, G, pn.plan, d, at + 0.35, colourOf(x.win), 0.34);
        const mine = G.dots.filter((q) => PLANS[pn.plan](q.c, q.r) === d);
        // the rival's voters in this district react: split ones hop, packed ones squeeze
        const target = mine.filter((q) => q.p !== pn.drawer);
        if (pn.plan === 'crack') tl.to(target.map((q) => q.g), { y: '-=12', duration: 0.18, yoyo: true, repeat: 1, stagger: 0.03, ease: 'power1.out' }, at + 0.4);
        else tl.to(target.map((q) => q.g), { scale: 0.78, duration: 0.22, yoyo: true, repeat: 1, stagger: 0.015, transformOrigin: '50% 50%' }, at + 0.4);
        const colLeft = pn.x + 100 + d * 128;
        const lab = SW.html('div', { 'data-text': '', text: 'D' + (d + 1) }, layer);
        Object.assign(lab.style, { position: 'absolute', left: colLeft + 'px', top: '650px', width: '128px', textAlign: 'center', fontFamily: FONT.data, fontWeight: 500, fontSize: '44px', color: '#5b6670' });
        const sc = SW.html('div', { 'data-text': '', text: `${x.A}–${x.B}` }, layer);
        Object.assign(sc.style, { position: 'absolute', left: colLeft + 'px', top: '710px', width: '128px', textAlign: 'center', fontFamily: FONT.data, fontWeight: 700, fontSize: '44px', color: x.win === 'A' ? P.ochreInk : P.terra });
        appear(tl, lab, at + 0.2, null, { y: 16 });
        appear(tl, sc, at + 0.45, null, { y: 30, scale: 1.4 });
      });
      // the result
      const win = pn.drawer, n = seats(pn.tal, win), other = 5 - n;
      const res = kin(tl, layer, `${win === 'A' ? 'Ochre' : 'Terracotta'} wins ${n}–${other}`, { left: pn.x + 100, top: 790, width: 700, size: 64, colour: P.ink, hi: [`${n}–${other}`], hiColour: win === 'A' ? P.ochreInk : P.terra }, s + 18.6 + k * 0.5, null);
      kin(tl, layer, `with ${win === 'A' ? 30 : 20} of 50 votes`, { left: pn.x + 100, top: 875, width: 700, size: 44, font: 'text', weight: 500, colour: '#5b6670', hi: [win === 'A' ? '30' : '20'], hiColour: win === 'A' ? P.ochreInk : P.terra }, s + 19.4 + k * 0.5, null);
      // closing: the camera leans into each map in turn
      tl.to(wrap, { scale: 1.05, duration: 2.5, ease: 'sine.inOut', yoyo: true, repeat: 1, transformOrigin: '50% 50%' }, s + 21 + k * 2.4);
      void res;
    });
    must(seats(CRACK, 'A') + seats(CRACK, 'B') === 5, 'crack seats');
    kin(tl, layer, 'Illustration: imagined voters and districts', { left: 96, top: 960, width: 1200, size: 44, font: 'text', weight: 500, colour: '#5b6670' }, s + 1.0, s + 24.5);
    kin(tl, layer, 'Same voters. Same votes. Only the lines moved.', { left: 96, top: 955, width: 1728, size: 52, align: 'center', colour: P.ink, hi: ['lines', 'moved.'], hiColour: P.terra }, s + 25.0, null);
  };

  // ================================================================================================
  // C. India (30 s, dark): the map in 2.5D; +50% everywhere; two states, two readings
  SW.SCENES.c_india = function (tl, ctx, layer, t) {
    const s = t.start;
    box(layer, { inset: 0, background: `radial-gradient(ellipse at 30% 50%, ${P.mid3} 0%, ${P.mid} 60%, #0a141a 100%)` });
    field(tl, layer, t, P.paper, 80, SW.seed('c-far'), 0.5);
    const outer = box(layer, { inset: 0 });
    const tilt = box(outer, { left: '110px', top: '80px', width: '820px', height: '900px' });
    const svg = SW.svg(820, 900, tilt);
    const SC = 0.8;
    const map = C.indiaMap(svg, { x: 10, y: 10, scale: SC, id: 'look-map', water: false, neighbours: false });
    const names = Object.keys(map.states);
    names.forEach((n) => { const p = map.states[n]; p.setAttribute('fill', P.mid2); p.setAttribute('stroke', P.paper); p.setAttribute('stroke-width', 1.6 / SC); });
    // where two states sit on screen once the map has tilted: measure, then let the timeline take over
    const TILT = { rotationX: 26, rotationZ: -4, transformPerspective: 1500, transformOrigin: '50% 60%' };
    gsap.set(tilt, TILT);
    const mark = (n) => {
      const c = map.centroid(n);
      const m = SW.el('circle', { cx: c.x, cy: c.y, r: 1, fill: 'none' }, svg);
      const b = m.getBoundingClientRect(), o = outer.getBoundingClientRect();
      return { x: b.left + b.width / 2 - o.left, y: b.top + b.height / 2 - o.top };
    };
    const UP = mark('Uttar Pradesh'), KA = mark('Karnataka');
    tl.fromTo(tilt, { rotationX: 48, rotationZ: -12, y: 60, scale: 0.92, transformPerspective: 1500, transformOrigin: '50% 60%' },
      Object.assign({ y: 0, scale: 1, duration: 3.2, ease: 'power3.out', immediateRender: true }, TILT), s);
    tl.fromTo(outer, { scale: 1 }, { scale: 1.05, duration: t.end - s, ease: 'none', transformOrigin: '30% 50%', immediateRender: true }, s);
    // borders draw on, north to south
    const byY = names.slice().sort((a, b) => map.centroid(a).y - map.centroid(b).y);
    byY.forEach((n, i) => tl.from(map.states[n], { drawSVG: '0%', fillOpacity: 0, duration: 1.2, ease: 'power2.inOut' }, s + 0.2 + i * 0.04));
    kin(tl, layer, 'Borders as administered; disputed areas hatched', { left: 110, top: 960, width: 1100, size: 44, font: 'text', weight: 500, colour: P.mute }, s + 0.8, null);

    kin(tl, layer, 'India, 2026', { left: 1190, top: 110, width: 634, size: 88 }, s + 0.6, s + 7.6);
    kin(tl, layer, 'A Bill passed by both Houses in December', { left: 1190, top: 230, width: 634, size: 48, font: 'text', weight: 600, colour: P.paper }, s + 1.6, s + 7.6);
    // every state, +50%: a wave of ochre from north to south
    const big = kin(tl, layer, '+50%', { left: 1190, top: 430, width: 634, size: 180, colour: P.ochre }, s + 3.4, s + 7.6);
    tl.from(big, { scale: 0.6, duration: 0.9, ease: 'back.out(2)', transformOrigin: '0% 50%' }, s + 3.4);
    kin(tl, layer, 'seats for every state', { left: 1190, top: 650, width: 634, size: 52, colour: P.paper }, s + 3.9, s + 7.6);
    byY.forEach((n, i) => {
      tl.to(map.states[n], { attr: { fill: P.ochre }, duration: 0.35, ease: 'power1.out' }, s + 3.6 + i * 0.05);
      tl.to(map.states[n], { attr: { fill: P.mid2 }, duration: 0.8, ease: 'power1.in' }, s + 4.3 + i * 0.05);
    });
    const src1 = C.sourceCard(layer, { ctx, text: 'Source: PRS Legislative Research', left: 1190, width: 634, bottom: 54 });
    appear(tl, src1.el, s + 3.6, s + 7.6);

    // two states: bars rise out of the map
    tl.to(map.states['Uttar Pradesh'], { attr: { fill: P.terra }, duration: 0.6 }, s + 7.8);
    tl.to(map.states.Karnataka, { attr: { fill: P.ochre }, duration: 0.6 }, s + 8.1);
    names.filter((n) => n !== 'Uttar Pradesh' && n !== 'Karnataka').forEach((n) => tl.to(map.states[n], { attr: { fill: '#13232d' }, duration: 0.6 }, s + 7.8));
    const PX = Math.min(3, (UP.y - 150) / 120);
    must(PX > 1.2, `no room for the bars (UP at y ${UP.y.toFixed(0)})`);
    function bar(at, pt, from, to, colour, name, labelSide) {
      const W = 64, D = 18;
      const b = box(outer, { left: pt.x - W / 2 + 'px', top: pt.y + 'px', width: W + D + 'px', height: '0px' });
      const front = box(b, { left: '0px', bottom: '0px', width: W + 'px', height: from * PX + 'px', background: colour, transformOrigin: '50% 100%' });
      const side = box(b, { left: W + 'px', bottom: D / 2 + 'px', width: D + 'px', height: from * PX + 'px', background: colour, filter: 'brightness(0.62)', transform: 'skewY(-27deg)', transformOrigin: '0 100%' });
      const top = box(b, { left: '0px', width: W + 'px', height: D + 'px', background: colour, filter: 'brightness(1.3)', transform: 'skewX(-45deg) translateX(9px)', transformOrigin: '0 100%' });
      const place = (h) => { top.style.bottom = h + 'px'; };
      place(from * PX);
      const st = { h: from * PX };
      tl.fromTo([front, side], { height: 0 }, { height: from * PX, duration: 0.9, ease: 'power3.out', immediateRender: true }, at);
      tl.fromTo(st, { h: 0 }, { h: from * PX, duration: 0.9, ease: 'power3.out', onUpdate: () => place(st.h), immediateRender: false }, at);
      tl.fromTo(b, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, immediateRender: true }, at);
      // grow by half
      tl.to([front, side], { height: to * PX, duration: 1.6, ease: 'power2.inOut' }, at + 3.0);
      tl.to(st, { h: to * PX, duration: 1.6, ease: 'power2.inOut', onUpdate: () => place(st.h) }, at + 3.0);
      const lx = labelSide < 0 ? pt.x - 260 : pt.x + 60;
      const num = counter(tl, outer, { left: lx, top: 0, width: 200, align: labelSide < 0 ? 'right' : 'left', size: 64, colour }, from, to, at + 3.0, 1.6);
      // the number rides on top of the bar
      const ride = { y: pt.y - from * PX - 70 };
      num.style.top = ride.y + 'px';
      tl.fromTo(ride, { y: pt.y - 70 }, { y: pt.y - from * PX - 70, duration: 0.9, ease: 'power3.out', onUpdate: () => { num.style.top = ride.y + 'px'; }, immediateRender: false }, at);
      tl.to(ride, { y: pt.y - to * PX - 70, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { num.style.top = ride.y + 'px'; } }, at + 3.0);
      appear(tl, num, at + 0.3, null, { y: 0 });
      return b;
    }
    bar(s + 8.4, UP, 80, 120, P.terra, 'Uttar Pradesh', 1);
    bar(s + 8.8, KA, 28, 42, P.ochre, 'Karnataka', 1);
    kin(tl, layer, 'Uttar Pradesh 80 → 120', { left: 1190, top: 110, width: 634, size: 52, hi: ['80', '→', '120'], hiColour: P.terra }, s + 8.4, s + 21.8);
    kin(tl, layer, 'Karnataka 28 → 42', { left: 1190, top: 190, width: 634, size: 52, hi: ['28', '→', '42'], hiColour: P.ochre }, s + 8.9, s + 21.8);
    const src2 = C.sourceCard(layer, { ctx, text: 'Source: The News Minute (Siddaramaiah, 27 Nov 2026)', left: 1190, width: 634, bottom: 54 });
    src2.el.querySelector('[data-text]').style.whiteSpace = 'normal';
    appear(tl, src2.el, s + 8.4, s + 21.8);

    // two readings of the same numbers
    kin(tl, layer, 'The gap grows', { left: 1190, top: 330, width: 634, size: 44, font: 'data', upper: true, colour: P.mute }, s + 13.0, s + 21.8);
    counter(tl, layer, { left: 1190, top: 400, width: 634, size: 96, colour: P.paper }, 52, 78, s + 13.4, 1.8);
    appear(tl, layer.lastChild, s + 13.2, s + 21.8, { y: 20 });
    kin(tl, layer, 'seats between them', { left: 1190, top: 510, width: 634, size: 44, font: 'text', weight: 500, colour: P.paper }, s + 13.6, s + 21.8);
    kin(tl, layer, 'The ratio holds', { left: 1190, top: 610, width: 634, size: 44, font: 'data', upper: true, colour: P.mute }, s + 16.4, s + 21.8);
    kin(tl, layer, '80 ÷ 28 = 2.86', { left: 1190, top: 680, width: 634, size: 52, font: 'data', colour: P.paper }, s + 16.8, s + 21.8);
    kin(tl, layer, '120 ÷ 42 = 2.86', { left: 1190, top: 750, width: 634, size: 52, font: 'data', colour: P.paper, hi: ['2.86'] }, s + 17.6, s + 21.8);
    must(Math.abs(80 / 28 - 120 / 42) < 1e-9 && (80 / 28).toFixed(2) === '2.86' && 120 - 42 === 78 && 80 - 28 === 52, 'India arithmetic');

    // what the law fixes, and what it leaves open
    kin(tl, layer, 'Each state’s share of seats: frozen until 2051', { left: 1190, top: 110, width: 634, size: 56, hi: ['frozen', 'until', '2051'] }, s + 22.2, null);
    const lock = box(layer, { left: '1190px', top: '330px', width: '120px', height: '120px' });
    const ls = SW.svg(120, 120, lock);
    SW.el('path', { d: 'M34 54 V38 a26 26 0 0 1 52 0 V54', fill: 'none', stroke: P.ochre, 'stroke-width': 9, 'stroke-linecap': 'round' }, ls);
    SW.el('rect', { x: 20, y: 52, width: 80, height: 60, rx: 10, fill: P.ochre }, ls);
    tl.fromTo(lock, { autoAlpha: 0, y: -60, rotation: -20 }, { autoAlpha: 1, y: 0, rotation: 0, duration: 0.7, ease: 'bounce.out', immediateRender: true }, s + 23.0);
    kin(tl, layer, 'Same share. Bigger gap.', { left: 1190, top: 500, width: 634, size: 72, hi: ['Bigger', 'gap.'], hiColour: P.terra }, s + 24.6, null);
    kin(tl, layer, 'Which number matters more?', { left: 1190, top: 680, width: 634, size: 52, font: 'text', weight: 600, colour: P.mute }, s + 26.4, null);
    const src3 = C.sourceCard(layer, { ctx, text: 'Source: PRS Legislative Research', left: 1190, width: 634, bottom: 54 });
    appear(tl, src3.el, s + 22.2, null);
  };
})();
