// YouTube scenes for 001-delimitation-india (storyboard/youtube.json, script v4). Landscape 1920 x 1080.
// Layout: the picture fills the left two-thirds (full bleed allowed); text lives in a right-hand
// column inside the safe zone (left 96, top 54, right 1824, bottom 1026). Every text has a lifetime
// [from, to] so two texts never share a slot at once. Three ideas never share a picture:
// boundaries inside a state, seats per state, people per MP. 850 always reads "maximum";
// 824 always reads "about 824 elected seats (PRS)".
(function () {
  const SW = window.SW, C = SW.components;
  const T = () => SW.tokens.colours, M = () => SW.tokens.motion;
  const CX = 1190, CW = 634, BOTTOM = 54;            // text column; bottom safe margin
  const SLOT = [0, 110, 400, 560, 690];             // slot tops (1-based)
  const PRS = 'Source: PRS Legislative Research';
  const art = (layer, ctx) => SW.svg(ctx.w, ctx.h, SW.html('div', { class: 'layer' }, layer));

  function say(layer, ctx, text, o) {
    const e = SW.html('div', { class: o.cls || 'txt title', 'data-text': '', text }, layer);
    Object.assign(e.style, { position: 'absolute', left: (o.left ?? CX) + 'px', width: (o.width ?? CW) + 'px',
      whiteSpace: o.pre ? 'pre' : 'normal', fontSize: (o.size || 64) + 'px', lineHeight: 1.1, textAlign: o.align || 'left',
      color: o.colour || T().ink, background: o.bare ? 'none' : 'var(--paper)', boxShadow: o.bare ? 'none' : '0 0 0 12px var(--paper)' });
    e.style.top = (o.top ?? SLOT[o.slot || 1]) + 'px';
    return e;
  }
  // show el from a to b (b omitted: to the scene's end)
  const life = (tl, el, a, b) => {
    tl.fromTo(el, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: M().reveal_s, ease: 'power2.out', immediateRender: true }, a);
    if (b != null) tl.to(el, { opacity: 0, duration: 0.3 }, b - 0.35);
    return el;
  };
  // a text in a slot for [a, b]
  const line = (tl, layer, ctx, text, a, b, o) => life(tl, say(layer, ctx, text, o || {}), a, b);
  // an art group shown for [a, b]
  const show = (tl, g, a, b) => {
    tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: true }, a);
    if (b != null) tl.to(g, { opacity: 0, duration: 0.4 }, b - 0.45);
    return g;
  };
  const card = (tl, layer, ctx, text, a, b) => {
    const c = C.sourceCard(layer, { ctx, text, left: CX, width: CW, bottom: BOTTOM });
    life(tl, c.el, a, b);
    return c;
  };
  const drift = (tl, el, a, b, s) => SW.pushIn(tl, el, { start: a, dur: b - a, scale: s || 1.05, ox: 600, oy: 540 });
  const mapAt = (g, id) => C.indiaMap(g, { x: 150, y: 66, scale: 0.88, id, water: false });
  const conv = (tl, layer, ctx, map, a, b) => life(tl, say(layer, ctx, map.convention, { left: 110, top: 966, width: 1040, cls: 'sw-label', size: ctx.minPx, colour: T().slate }), a, b);

  // ---------- 1. The controversy
  SW.SCENES.s01_controversy = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const g = SW.el('g', {}, svg);
    const map = mapAt(g, 'y1-map');
    conv(tl, layer, ctx, map, t.start, null);
    ['Uttar Pradesh', 'Rajasthan', 'Madhya Pradesh', 'Maharashtra', 'Bihar', 'Karnataka', 'Tamil Nadu', 'Andhra Pradesh', 'Gujarat', 'Odisha', 'West Bengal', 'Kerala']
      .forEach((n, i) => C.constituencyMesh(map, { state: n, seed: SW.seed('y1' + n), cell: 20, id: 'y1-m' + i }).draw(tl, t.start + 0.2 + i * 0.25, 0.5));
    drift(tl, g, t.start, t.end, 1.06);
    const b = SW.el('g', {}, svg);
    const bg = SW.el('g', { transform: 'translate(60 690) scale(0.5)' }, b);
    SW.el('rect', { x: -200, y: 610, width: 1400, height: 400, fill: T().paper }, bg);
    C.civicBuilding(bg, { id: 'y1-bldg' });
    tl.from(b, { y: 500, duration: 1.4, ease: 'power3.out' }, t.start + 0.8);
    tl.to(b, { opacity: 0, duration: 0.6 }, t.p(4) - 0.6);
    ['PASSED · LOK SABHA', 'PASSED · RAJYA SABHA'].forEach((s, i) => {
      const st = say(layer, ctx, s, { top: 170 + i * 150, left: CX + 40, width: CW - 80, size: 48, cls: 'txt tag', align: 'center', colour: T().signal_red });
      Object.assign(st.style, { boxSizing: 'border-box', border: `6px solid ${T().signal_red}`, padding: '8px 0', transform: `rotate(${i ? 3 : -4}deg)` });
      tl.from(st, { opacity: 0, scale: 1.7, duration: 0.3, ease: 'back.out(2)' }, t.start + 0.8 + i * 1.6);
      tl.to(st, { opacity: 0, duration: 0.3 }, t.p(3) - 0.35);
    });
    card(tl, layer, ctx, PRS, t.start + 1.0, t.p(3));
    line(tl, layer, ctx, 'WHO GETS MORE REPRESENTATION?', t.p(3), t.p(6), { size: 68 });
    ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana'].forEach((n, i) => map.fill(tl, n, t.p(4) + i * 0.15, T().teal));
    line(tl, layer, ctx, '50 years ago?', t.p(5), t.p(6), { slot: 3, size: 72, colour: T().teal });
    const yr = C.counter(layer, { ctx, left: CX, top: 300, value: 2026, size: 200, grouping: false });
    yr.el.style.color = T().teal;
    life(tl, yr.el, t.p(6));
    yr.run(tl, t.p(6) + 0.6, 2026, 1971, Math.min(4, t.end - t.p(6) - 1));
  };

  // ---------- 2. The story begins in 1971
  SW.SCENES.s02_1971 = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const g = show(tl, SW.el('g', {}, svg), t.start, t.p(10));
    const map = mapAt(g, 'y2-map');
    conv(tl, layer, ctx, map, t.start, t.p(10));
    drift(tl, g, t.start, t.p(10), 1.05);
    const r = SW.rng(SW.seed('y2-dots'));
    const dots = [];
    for (const name of Object.keys(SW.data.india.states)) {
      const c = map.centroid(name);
      for (let k = 0; k < 3; k++) dots.push(SW.el('circle', { cx: c.x + r.range(-18, 18), cy: c.y + r.range(-18, 18), r: 6, fill: r.pick([T().slate, T().teal, T().ink]) }, g));
    }
    tl.from(dots, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s, stagger: { amount: 3, from: 'random' } }, t.p(7) + 0.5);
    line(tl, layer, ctx, 'CENSUS 1971', t.p(7), t.p(8), { size: 96, colour: T().teal });
    line(tl, layer, ctx, 'More people → more seats', t.p(8), t.p(10), { size: 72 });
    card(tl, layer, ctx, 'Source: Wikipedia; PRS Legislative Research', t.p(7) + 0.5, t.p(10));
    // real states: family planning widely adopted (teal) vs higher fertility (ochre), C41
    const two = show(tl, SW.el('g', {}, svg), t.p(10), t.p(12));
    const m2 = mapAt(two, 'y2-map2');
    conv(tl, layer, ctx, m2, t.p(10), t.p(12));
    ['Tamil Nadu', 'Kerala'].forEach((n, i) => m2.fill(tl, n, t.p(10) + 0.3 + i * 0.2, T().teal));
    ['Uttar Pradesh', 'Bihar'].forEach((n, i) => m2.fill(tl, n, t.p(10) + 0.9 + i * 0.2, T().ochre));
    const r2 = SW.rng(SW.seed('y2-grow')), grow = [];
    for (const [n, k] of [['Uttar Pradesh', 26], ['Bihar', 18], ['Tamil Nadu', 4], ['Kerala', 2]]) {
      const c = m2.centroid(n);
      for (let i = 0; i < k; i++) grow.push(SW.el('circle', { cx: c.x + r2.range(-40, 40), cy: c.y + r2.range(-22, 22), r: 6, fill: T().ink }, two));
    }
    tl.from(grow, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s, stagger: { amount: Math.max(2, t.p(12) - t.p(10) - 2), from: 'random' } }, t.p(10) + 1.2);
    line(tl, layer, ctx, '■ Family planning widely adopted', t.p(10), t.p(11), { slot: 3, cls: 'sw-label', size: 48, colour: T().teal });
    line(tl, layer, ctx, '■ Higher fertility rates', t.p(10) + 0.6, t.p(11), { slot: 4, cls: 'sw-label', size: 48, colour: T().ochre });
    card(tl, layer, ctx, 'Source: Wikipedia', t.p(10), t.p(12));
    line(tl, layer, ctx, 'Lose seats?', t.p(11), t.p(12), { size: 96, colour: T().signal_red });
    // the next 50 years
    const tlz = C.timeline(layer, { ctx, left: 160, top: 480, width: 900, items: [{ label: '1971', sub: 'Census' }, { label: '1976', sub: 'Seats frozen' }, { label: '2026', sub: 'Today' }] });
    tl.set(tlz.el, { opacity: 0 }, t.start);
    tl.set(tlz.el, { opacity: 1 }, t.p(12));
    tlz.draw(tl, t.p(12), 1.2);
    tlz.cards.forEach((_, i) => tlz.reveal(tl, i, t.p(12) + 0.6 + i * 0.8));
    line(tl, layer, ctx, 'The next 50 years', t.p(12), null, { size: 84 });
  };

  // ---------- 3. The freeze
  SW.SCENES.s03_the_freeze = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const g = SW.el('g', {}, svg);
    const sc = 0.88, mx = 150, my = 66;
    const map = mapAt(g, 'y3-map');
    conv(tl, layer, ctx, map, t.start, null);
    drift(tl, g, t.start, t.end, 1.05);
    line(tl, layer, ctx, '1976 · 42nd Amendment', t.p(13), t.p(15), { size: 80 });
    line(tl, layer, ctx, 'During the Emergency', t.p(13) + 0.8, t.p(14), { slot: 2, size: 60, colour: T().slate });
    card(tl, layer, ctx, 'Source: Wikipedia; PRS Legislative Research', t.p(13) + 0.6, t.p(15));
    // seat numbers on two real states, locked
    map.fill(tl, 'Uttar Pradesh', t.p(14) + 0.3, T().ochre);
    map.fill(tl, 'Tamil Nadu', t.p(14) + 0.6, T().teal);
    const tag = (text, name, top, at) => {
      const e = line(tl, layer, ctx, text, at, t.p(19), { top, cls: 'sw-label', size: 52 });
      const c = map.centroid(name);
      const ln = SW.el('path', { d: `M${CX - 20} ${top + 32} L${c.x} ${c.y}`, stroke: T().ink, 'stroke-width': 3, fill: 'none' }, svg);
      tl.fromTo(ln, { drawSVG: '0%' }, { drawSVG: '100%', duration: M().reveal_s, immediateRender: true }, at + 0.2);
      tl.to(ln, { opacity: 0, duration: 0.3 }, t.p(19) - 0.35);
      return e;
    };
    tag('Uttar Pradesh: 80 seats 🔒', 'Uttar Pradesh', SLOT[3], t.p(14) + 0.3);
    tag('Tamil Nadu: 39 seats 🔒', 'Tamil Nadu', SLOT[4], t.p(14) + 0.6);
    const f = C.freezeLock(g, { x: mx, y: my, w: 1000 * sc, h: 1078 * sc, seed: SW.seed('y3-frost'), lockSize: 110 });
    f.settle(tl, t.p(14) + 1.2, 1.2);
    card(tl, layer, ctx, PRS, t.p(15), null);
    line(tl, layer, ctx, 'FROZEN: seats per state', t.p(15), t.p(19), { size: 64, colour: T().teal });
    line(tl, layer, ctx, 'NOT FROZEN: lines inside a state', t.p(15) + 1.2, t.p(19), { slot: 2, size: 52, colour: T().slate });
    // people keep growing; the numbers don't
    const r = SW.rng(SW.seed('y3-dots'));
    const dots = [];
    for (const name of Object.keys(SW.data.india.states)) {
      const c = map.centroid(name);
      for (let k = 0; k < 4; k++) dots.push(SW.el('circle', { cx: c.x + r.range(-22, 22), cy: c.y + r.range(-22, 22), r: 6, fill: r.pick([T().slate, T().teal, T().ink]) }, g));
    }
    tl.from(dots, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s, stagger: { amount: Math.max(2, t.p(19) - t.p(16) - 1), from: 'random' } }, t.p(16));
    line(tl, layer, ctx, "Why? So family planning wouldn't cost seats", t.p(19), t.p(20), { size: 64 });
    line(tl, layer, ctx, '2001: freeze extended to the first Census after 2026', t.p(20), t.p(21), { size: 60 });
    line(tl, layer, ctx, '2008: lines redrawn with the 2001 Census', t.p(21), t.p(22), { size: 60 });
    ['Uttar Pradesh', 'Maharashtra', 'Karnataka'].forEach((n, i) => C.constituencyMesh(map, { state: n, seed: SW.seed('y3b' + n), cell: 16, id: 'y3-m' + i }).draw(tl, t.p(21) + 0.4 + i * 0.5, 1.0));
    line(tl, layer, ctx, 'Seats per state: still 1971 numbers', t.p(22), null, { size: 72, colour: T().teal });
  };

  // ---------- 4. What is delimitation?
  SW.SCENES.s04_what_is_delimitation = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    line(tl, layer, ctx, 'DELIMITATION', t.p(24), t.p(26), { size: 104, colour: T().teal });
    line(tl, layer, ctx, 'Drawing the lines, and sharing out the seats', t.p(25), t.p(26), { slot: 2, size: 56 });
    card(tl, layer, ctx, PRS, t.p(25), null);
    const d = C.realState(svg, { name: 'Karnataka', x: 90, y: 90, w: 1020, h: 860, people: 220, parts: 10, seed: SW.seed('y4-div') });
    show(tl, d.g, t.p(26), t.p(29));
    d.draw(tl, t.p(26));
    d.fill(tl, t.p(26) + 0.4, 2.0);
    d.divide(tl, t.p(26) + 1.4, 2.5);
    line(tl, layer, ctx, 'Example only: real outline, imagined lines and numbers', t.p(26), t.p(29), { slot: 4, cls: 'sw-label', size: 44, colour: T().slate });
    line(tl, layer, ctx, '10 constituencies · 1 MP each', t.p(26) + 0.8, t.p(27), { size: 64 });
    line(tl, layer, ctx, '10 lakh people', t.p(27), t.p(28), { size: 64, colour: T().teal });
    line(tl, layer, ctx, '30 lakh people', t.p(27) + 1.2, t.p(28), { slot: 2, size: 64, colour: T().ochre });
    d.redraw(tl, t.p(28) + 0.6, 2.4);
    line(tl, layer, ctx, 'Redraw: similar populations', t.p(28), t.p(29), { size: 72, colour: T().teal });
    // seats between states: the real map
    const g = show(tl, SW.el('g', {}, svg), t.p(29), null);
    const map = mapAt(g, 'y4-map');
    conv(tl, layer, ctx, map, t.p(29), null);
    drift(tl, g, t.p(29), t.end, 1.04);
    ['Uttar Pradesh', 'Maharashtra', 'West Bengal', 'Bihar', 'Tamil Nadu', 'Madhya Pradesh', 'Karnataka', 'Gujarat', 'Rajasthan', 'Andhra Pradesh']
      .forEach((n, i) => map.fill(tl, n, t.p(29) + 0.4 + i * 0.2, i % 2 ? T().teal : T().ochre));
    line(tl, layer, ctx, 'It can also change seats per state', t.p(29), null, { size: 72 });
  };

  // ---------- 5. Why are southern states concerned?
  SW.SCENES.s05_south = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const g = show(tl, SW.el('g', {}, svg), t.start, t.p(38));
    const map = mapAt(g, 'y5-map');
    conv(tl, layer, ctx, map, t.start, t.p(38));
    drift(tl, g, t.start, t.p(38), 1.05);
    line(tl, layer, ctx, 'The North–South debate', t.p(31), t.p(33), { size: 80 });
    ['Tamil Nadu', 'Kerala'].forEach((n, i) => map.fill(tl, n, t.p(32) + i * 0.3, T().teal));
    ['Uttar Pradesh', 'Bihar'].forEach((n, i) => map.fill(tl, n, t.p(32) + 1.2 + i * 0.3, T().ochre));
    line(tl, layer, ctx, '■ Family planning widely adopted', t.p(32), t.p(35), { slot: 3, cls: 'sw-label', size: 48, colour: T().teal });
    line(tl, layer, ctx, '■ Higher fertility rates', t.p(32) + 1.2, t.p(35), { slot: 4, cls: 'sw-label', size: 48, colour: T().ochre });
    card(tl, layer, ctx, 'Source: Wikipedia; LawStreet Journal', t.p(32), t.p(38));
    line(tl, layer, ctx, 'If seats followed population:', t.p(33), t.p(35), { size: 64 });
    // arrows: shares move north
    const arrow = (name, up, col, at) => {
      const c = map.centroid(name), dy = up ? -150 : 150;
      const p = SW.el('path', { d: `M${c.x + 40} ${c.y - dy / 2} L${c.x + 40} ${c.y + dy / 2} M${c.x + 24} ${c.y + dy / 2 - (up ? -22 : 22)} L${c.x + 40} ${c.y + dy / 2} L${c.x + 56} ${c.y + dy / 2 - (up ? -22 : 22)}`, stroke: col, 'stroke-width': 16, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      tl.fromTo(p, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.8, immediateRender: true }, at);
    };
    arrow('Uttar Pradesh', true, T().ochre, t.p(34));
    arrow('Bihar', true, T().ochre, t.p(34) + 0.3);
    arrow('Tamil Nadu', false, T().teal, t.p(34) + 1.0);
    arrow('Kerala', false, T().teal, t.p(34) + 1.3);
    line(tl, layer, ctx, '“Why lose influence for controlling population?”', t.p(35), t.p(36), { size: 64, colour: T().teal });
    line(tl, layer, ctx, 'More people, more representatives?', t.p(37), t.p(38), { size: 72, colour: T().ochre });
    // both principles
    const sg = show(tl, SW.el('g', {}, svg), t.p(38), null);
    const s = C.balanceScale(layer, { ctx, svg: sg, x: 600, y: 330, span: 720, labels: ['Equal\ncitizens', 'Fair to\nstates'] });
    s.layout();
    const labs = layer.querySelectorAll('.sw-scale ~ div, .sw-label');
    tl.set([...layer.querySelectorAll('.sw-label')].filter((e) => /citizens|states$/.test(e.textContent)), { opacity: 0 }, t.start);
    tl.to([...layer.querySelectorAll('.sw-label')].filter((e) => /citizens|states$/.test(e.textContent)), { opacity: 1, duration: 0.4 }, t.p(38) + 0.2);
    s.tilt(tl, t.p(39), -12, 1.0);
    s.tilt(tl, t.p(39) + 2.0, 12, 1.0);
    s.level(tl, t.p(40), 0.8);
    line(tl, layer, ctx, 'The heart of the debate', t.p(39), null, { size: 80 });
  };

  // ---------- 6. The 2026 proposal
  SW.SCENES.s06_2026_proposal = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    // April: defeated
    const d1 = C.documentCard(layer, { ctx, left: 200, top: 200, width: 760, kicker: 'April 2026', title: 'Constitution (131st Amendment) Bill', lines: 4 });
    life(tl, d1.el, t.p(42), t.p(45));
    d1.strike(tl, t.p(43) + 0.6);
    card(tl, layer, ctx, PRS, t.p(42), t.p(44));
    line(tl, layer, ctx, '298–230: short of two-thirds', t.p(43), t.p(44), { size: 72, colour: T().signal_red });
    line(tl, layer, ctx, 'Related bills withdrawn', t.p(44), t.p(45), { size: 72 });
    card(tl, layer, ctx, 'Source: LawStreet Journal; PRS Legislative Research', t.p(44), t.p(45));
    // November: three bills
    const d2 = C.documentCard(layer, { ctx, left: 200, top: 200, width: 760, kicker: '30 November 2026', title: 'Three new bills', lines: 4 });
    life(tl, d2.el, t.p(45), t.p(47));
    line(tl, layer, ctx, '30 Nov 2026: three new bills', t.p(45), t.p(47), { size: 72 });
    card(tl, layer, ctx, PRS, t.p(45), t.p(56));
    // +50%, 850 maximum, about 824 elected
    const h543 = C.hemicycle(svg, { cx: 600, cy: 860, r0: 140, r1: 470, n: 543 });
    show(tl, h543.g, t.p(47), t.p(50));
    h543.appear(tl, t.p(47), 1.2);
    line(tl, layer, ctx, '+50% seats: Lok Sabha and Assemblies', t.p(47), t.p(48), { size: 72, colour: T().teal });
    line(tl, layer, ctx, 'Maximum: 550 → 850', t.p(48), t.p(50), { size: 72 });
    const mx = C.counter(layer, { ctx, left: CX, top: SLOT[2] + 30, value: 550, size: 150, grouping: false });
    life(tl, mx.el, t.p(48), t.p(50));
    mx.run(tl, t.p(48) + 0.6, 550, 850, 2.2);
    const h824 = C.hemicycle(svg, { cx: 600, cy: 860, r0: 140, r1: 520, n: 824, colour: T().paper_shade });
    show(tl, h824.g, t.p(50), t.p(52));
    h824.appear(tl, t.p(50), 1.4);
    line(tl, layer, ctx, 'About 824 elected seats (PRS)', t.p(50), t.p(52), { size: 72, colour: T().teal });
    line(tl, layer, ctx, 'Every state and UT +50%', t.p(51), t.p(52), { slot: 3, size: 60 });
    // shares kept: bigger cake, same slices
    const cake = C.cake(svg, { x: 600, y: 540, r: 280, shares: [0.0718, 0.25, 0.22, 0.2, 0.2582], seed: SW.seed('y6-cake') });
    show(tl, cake.g, t.p(52), t.p(55));
    cake.show(tl, t.p(52));
    line(tl, layer, ctx, 'Shares kept until 2051', t.p(52), t.p(55), { size: 72 });
    cake.mark(tl, t.p(53), 0);
    cake.grow(tl, t.p(53) + 1.2, 1.25, 1.8);
    line(tl, layer, ctx, 'Tamil Nadu: 39 → 59 · share 7.18% → 7.16%', t.p(53) + 0.8, t.p(55), { slot: 3, size: 56, colour: T().teal });
    // women's reservation
    const h100 = C.hemicycle(svg, { cx: 600, cy: 820, r0: 200, r1: 470, n: 100, dot: 22 });
    show(tl, h100.g, t.p(55), null);
    h100.appear(tl, t.p(55), 0.8);
    h100.light(tl, t.p(56), 1 / 3, T().teal, 1.0);
    line(tl, layer, ctx, '33% of seats for women', t.p(56), t.p(57), { size: 80, colour: T().teal });
    line(tl, layer, ctx, '2023 law: after the next Census + delimitation', t.p(57), null, { size: 52, colour: T().slate });
    line(tl, layer, ctx, 'New: after the first delimitation under this Bill · 15 years', t.p(57) + 3.0, null, { slot: 3, size: 56, colour: T().teal });
    card(tl, layer, ctx, 'Source: LawStreet Journal; PRS Legislative Research', t.p(56), null);
  };

  // ---------- 7. Parliament
  SW.SCENES.s07_parliament = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    line(tl, layer, ctx, 'Special majority', t.p(59), t.p(61), { size: 88 });
    const bars = SW.html('div', {}, layer);
    tl.set(bars, { opacity: 0 }, t.start);
    const bar = (label, frac, top, col) => {
      const tr = SW.html('div', {}, bars);
      Object.assign(tr.style, { position: 'absolute', left: '160px', top: top + 'px', width: '900px', height: '90px', border: `4px solid ${T().ink}`, boxSizing: 'border-box', background: T().paper });
      const f = SW.html('div', {}, tr);
      Object.assign(f.style, { position: 'absolute', left: '0', top: '0', bottom: '0', width: (frac * 100) + '%', background: col, transformOrigin: '0 50%' });
      return f;
    };
    const f1 = bar('', 0.5, 300, T().teal), f2 = bar('', 2 / 3, 620, T().ochre);
    tl.to(bars, { opacity: 1, duration: 0.4 }, t.p(60));
    tl.from(f1, { scaleX: 0, duration: 1.2 }, t.p(60) + 0.3);
    tl.from(f2, { scaleX: 0, duration: 1.2 }, t.p(60) + 1.8);
    tl.to(bars, { opacity: 0, duration: 0.4 }, t.p(61) - 0.4);
    line(tl, layer, ctx, 'More than half of all members', t.p(60), t.p(61), { slot: 2, size: 56, colour: T().teal });
    line(tl, layer, ctx, 'Two-thirds of those voting', t.p(60) + 1.5, t.p(61), { slot: 3, size: 56, colour: T().ochre });
    const ls = C.voteBoard(layer, { ctx, left: 160, top: 170, width: 900, house: 'Lok Sabha', ayes: 363, noes: 166, date: '1 Dec 2026' });
    tl.set(ls.el, { opacity: 0 }, t.start); tl.set(ls.el, { opacity: 1 }, t.p(61));
    ls.show(tl, t.p(61)); ls.fill(tl, t.p(61) + 0.5); ls.decide(tl, t.p(61) + 3.2);
    tl.to(ls.el, { opacity: 0, duration: 0.4 }, t.p(66) - 0.4);
    const rs = C.voteBoard(layer, { ctx, left: 160, top: 560, width: 900, house: 'Rajya Sabha', ayes: 177, noes: 65, date: '3 Dec 2026' });
    tl.set(rs.el, { opacity: 0 }, t.start); tl.set(rs.el, { opacity: 1 }, t.p(63));
    rs.show(tl, t.p(63)); rs.fill(tl, t.p(63) + 0.5); rs.decide(tl, t.p(63) + 3.2);
    tl.to(rs.el, { opacity: 0, duration: 0.4 }, t.p(66) - 0.4);
    card(tl, layer, ctx, 'Source: Hindustan Times; LiveLaw; The Hindu; PRS', t.p(61), t.p(64));
    line(tl, layer, ctx, 'Three bills: all passed', t.p(64), t.p(66), { size: 80, colour: T().teal });
    card(tl, layer, ctx, 'Source: Hindustan Times; The Assam Tribune', t.p(64), null);
    // 28 states, 14 needed
    const grid = show(tl, SW.el('g', {}, svg), t.p(66), null);
    const boxes = [];
    for (let i = 0; i < 28; i++) {
      const x = 180 + (i % 7) * 130, y = 260 + Math.floor(i / 7) * 130;
      boxes.push(SW.el('rect', { x, y, width: 104, height: 104, rx: 14, fill: T().paper, stroke: i < 14 ? T().teal : T().slate, 'stroke-width': i < 14 ? 7 : 3, 'stroke-dasharray': i < 14 ? '' : '9 7' }, grid));
    }
    tl.from(boxes, { scale: 0, transformOrigin: '50% 50%', duration: 0.3, stagger: { amount: 1.4 } }, t.p(66) + 0.2);
    tl.to(boxes.slice(0, 14), { attr: { fill: T().paper_shade }, duration: 0.5, yoyo: true, repeat: 3 }, t.p(67) + 1.0);
    line(tl, layer, ctx, 'States: 14 of 28 must ratify', t.p(67), t.p(68), { size: 72 });
    line(tl, layer, ctx, "Then: the President's assent", t.p(68), t.p(69), { size: 72 });
    line(tl, layer, ctx, 'Then: a new Delimitation Commission', t.p(69), null, { size: 72, colour: T().teal });
  };

  // ---------- 8. Advantages
  SW.SCENES.s08_advantages = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    card(tl, layer, ctx, PRS, t.p(71), null);
    const h = C.hemicycle(svg, { cx: 600, cy: 820, r0: 140, r1: 470, n: 543 });
    show(tl, h.g, t.p(71), t.p(73));
    h.appear(tl, t.p(71), 1.2);
    line(tl, layer, ctx, '1 · More representation', t.p(71), t.p(73), { size: 72 });
    line(tl, layer, ctx, '543 seats since the 1970s', t.p(71) + 1.2, t.p(73), { slot: 3, size: 60, colour: T().teal });
    const w = C.hemicycle(svg, { cx: 600, cy: 820, r0: 200, r1: 470, n: 100, dot: 22 });
    show(tl, w.g, t.p(73), t.p(75));
    w.appear(tl, t.p(73), 0.8);
    w.light(tl, t.p(73) + 1.0, 1 / 3, T().teal, 1.0);
    line(tl, layer, ctx, "2 · Women's representation: 33%", t.p(73), t.p(75), { size: 72, colour: T().teal });
    const g = show(tl, SW.el('g', {}, svg), t.p(75), t.p(77));
    conv(tl, layer, ctx, mapAt(g, 'y8-map'), t.p(75), t.p(77));
    const f = C.freezeLock(g, { x: 150, y: 66, w: 880, h: 949, seed: SW.seed('y8-frost'), lockSize: 110 });
    f.settle(tl, t.p(75) + 0.6, 1.2);
    line(tl, layer, ctx, '3 · Shares kept until 2051', t.p(75), t.p(77), { size: 72 });
    const g2 = show(tl, SW.el('g', {}, svg), t.p(77), null);
    const map = mapAt(g2, 'y8-map2');
    conv(tl, layer, ctx, map, t.p(77), null);
    ['Uttar Pradesh', 'Maharashtra', 'Karnataka', 'Bihar', 'Rajasthan', 'Tamil Nadu'].forEach((n, i) => C.constituencyMesh(map, { state: n, seed: SW.seed('y8' + n), cell: 16, id: 'y8-m' + i }).draw(tl, t.p(77) + 0.4 + i * 0.4, 1.0));
    line(tl, layer, ctx, '4 · Lines redrawn with the latest Census', t.p(77), null, { size: 72, colour: T().teal });
  };

  // ---------- 9. Concerns
  SW.SCENES.s09_concerns = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    // 1: people per MP against the national average (PRS)
    const ch = show(tl, SW.el('g', {}, svg), t.p(80), t.p(82));
    const base = 600;
    SW.el('line', { x1: 140, y1: base, x2: 1100, y2: base, stroke: T().ink, 'stroke-width': 4 }, ch);
    const b1 = SW.el('rect', { x: 260, y: base - 32 * 9, width: 260, height: 32 * 9, fill: T().teal, stroke: T().ink, 'stroke-width': 3 }, ch);
    const b2 = SW.el('rect', { x: 720, y: base, width: 260, height: 22 * 9, fill: T().ochre, stroke: T().ink, 'stroke-width': 3 }, ch);
    tl.from(b1, { scaleY: 0, transformOrigin: '50% 100%', duration: 1.0 }, t.p(81) + 0.4);
    tl.from(b2, { scaleY: 0, transformOrigin: '50% 0%', duration: 1.0 }, t.p(81) + 1.2);
    line(tl, layer, ctx, 'National average', t.p(80), t.p(82), { left: 140, top: base + 14, width: 420, cls: 'sw-label', size: 44, colour: T().slate, bare: true });
    line(tl, layer, ctx, 'Tamil Nadu +32%', t.p(81) + 0.4, t.p(82), { left: 200, top: base - 32 * 9 - 70, width: 480, cls: 'sw-data', size: 52, colour: T().teal, bare: true });
    line(tl, layer, ctx, 'Bihar −22%', t.p(81) + 1.2, t.p(82), { left: 700, top: base + 22 * 9 + 16, width: 400, cls: 'sw-data', size: 52, colour: T().ochre, bare: true });
    line(tl, layer, ctx, '1 · Is representation balanced?', t.p(80), t.p(82), { size: 64 });
    line(tl, layer, ctx, 'Tamil Nadu: over-represented', t.p(81) + 0.4, t.p(82), { slot: 3, cls: 'sw-label', size: 48, colour: T().teal });
    line(tl, layer, ctx, 'Bihar: under-represented', t.p(81) + 1.2, t.p(82), { slot: 4, cls: 'sw-label', size: 48, colour: T().ochre });
    card(tl, layer, ctx, 'Source: PRS Legislative Research (estimates against the national average)', t.p(81), t.p(82));
    card(tl, layer, ctx, PRS, t.p(82), t.p(90));
    // 2: which Census
    const doc = C.documentCard(layer, { ctx, left: 260, top: 260, width: 680, kicker: 'Latest published Census', title: '2011', lines: 4 });
    life(tl, doc.el, t.p(82), t.p(83));
    line(tl, layer, ctx, '2 · Which Census? 2011, if in force now', t.p(82), t.p(83), { size: 64 });
    // 3: time per MP
    const clk = show(tl, SW.el('g', {}, svg), t.p(83), t.p(86));
    SW.el('circle', { cx: 600, cy: 540, r: 330, fill: T().paper, stroke: T().ink, 'stroke-width': 6 }, clk);
    const st = { a: 70 };
    const wedge = SW.el('path', { fill: T().teal, stroke: T().ink, 'stroke-width': 3 }, clk);
    const draw = () => { const a = st.a * Math.PI / 180; wedge.setAttribute('d', `M600 540 L600 210 A330 330 0 0 1 ${600 + 330 * Math.sin(a)} ${540 - 330 * Math.cos(a)} Z`); };
    draw();
    tl.to(st, { a: 46, duration: 3, ease: 'power2.inOut', onUpdate: draw }, t.p(84) + 0.5);
    line(tl, layer, ctx, '3 · Less time for each MP', t.p(83), t.p(86), { size: 72 });
    // the Rajya Sabha does not grow
    const lsG = C.hemicycle(svg, { cx: 330, cy: 700, r0: 70, r1: 230, n: 543, dot: 7 });
    const lsBig = C.hemicycle(svg, { cx: 330, cy: 700, r0: 70, r1: 280, n: 824, dot: 7, colour: T().paper_shade });
    const rsG = C.hemicycle(svg, { cx: 860, cy: 700, r0: 70, r1: 200, n: 245, dot: 7 });
    show(tl, lsG.g, t.p(86), t.p(86) + 4);
    show(tl, lsBig.g, t.p(86) + 3.6, t.p(90));
    show(tl, rsG.g, t.p(86), t.p(90));
    lsG.appear(tl, t.p(86), 1.0); rsG.appear(tl, t.p(86) + 0.5, 1.0); lsBig.appear(tl, t.p(86) + 3.6, 1.4);
    line(tl, layer, ctx, 'Lok Sabha', t.p(86), t.p(90), { left: 200, top: 740, width: 260, cls: 'sw-label', size: 48, align: 'center', bare: true });
    line(tl, layer, ctx, 'Rajya Sabha', t.p(86), t.p(90), { left: 720, top: 740, width: 280, cls: 'sw-label', size: 48, align: 'center', bare: true });
    line(tl, layer, ctx, "Lok Sabha grows · Rajya Sabha doesn't", t.p(86), t.p(90), { size: 64 });
    line(tl, layer, ctx, 'Lok Sabha gains weight in joint sittings', t.p(88), t.p(90), { slot: 3, size: 52, colour: T().teal });
    // 4: balance between states
    const g = show(tl, SW.el('g', {}, svg), t.p(90), null);
    const map = mapAt(g, 'y9-map');
    conv(tl, layer, ctx, map, t.p(90), null);
    ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana'].forEach((n, i) => map.fill(tl, n, t.p(90) + 0.4 + i * 0.15, T().teal));
    ['Uttar Pradesh', 'Bihar', 'Rajasthan', 'Madhya Pradesh'].forEach((n, i) => map.fill(tl, n, t.p(90) + 1.2 + i * 0.15, T().ochre));
    line(tl, layer, ctx, '4 · Balance between states', t.p(90), null, { size: 72 });
  };

  // ---------- 10. The bigger question
  SW.SCENES.s10_bigger_question = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const g = SW.el('g', {}, svg);
    C.indiaMap(g, { x: 470, y: 40, scale: 0.26, id: 'y10-map', water: false });
    const s = C.balanceScale(layer, { ctx, svg: g, x: 640, y: 360, span: 640, labels: ['Equal representation\nof citizens', 'Fairness\nbetween states'] });
    s.layout();
    s.tilt(tl, t.p(94), -12, 1.2);
    s.tilt(tl, t.p(95), 12, 1.2);
    s.level(tl, t.p(97), 1.0);
    const endAt = Math.max(t.p(105), t.end - 3.2);
    const labs = [...layer.querySelectorAll('.sw-label')];
    tl.to([g, ...labs], { opacity: 0, duration: 0.5 }, endAt - 0.6);
    line(tl, layer, ctx, 'Population today, or balance between states?', t.p(94), t.p(99), { size: 64 });
    line(tl, layer, ctx, 'Representation · Federalism · Women\'s participation', t.p(99), t.p(101), { size: 64, colour: T().teal });
    line(tl, layer, ctx, 'Can a democracy achieve both?', t.p(101), endAt, { size: 88 });
    const e = C.endCard(layer, { ctx, line: 'Sources in the description' });
    e.layout();
    tl.set(e.el, { opacity: 0 }, t.start);
    tl.set(e.el, { opacity: 1 }, endAt);
    e.show(tl, endAt);
  };
})();
