// Reel scenes for 001-delimitation-india (storyboard/reel.json, script v3). Portrait 1080 x 1920.
// Visual rules (docs/VISUAL_STANDARD.md "Motion and clarity"): illustrate the idea, not the sentence;
// one idea per screen; large type; something moves at least every 4 s; real places only with real
// data. Text stays in the Reel safe zone (left 120, top 288, right 888, bottom 1248) and above the
// burned-in captions (CAP: they fill the safe zone's bottom from y 1063); pictures may run full bleed behind.
(function () {
  const SW = window.SW, C = SW.components;
  const T = () => SW.tokens.colours, M = () => SW.tokens.motion;
  const S = { l: 120, t: 288, r: 888, b: 1248, w: 768 };
  const CAP = 1050;                       // nothing to read below this: the captions (config/platforms.json captions)
  const PRS = 'Source: PRS Legislative Research';
  const art = (layer, ctx) => SW.svg(ctx.w, ctx.h, SW.html('div', { class: 'layer' }, layer));

  // text on a paper backing; o.above places it just above another element
  function say(layer, ctx, text, o) {
    const e = SW.html('div', { class: o.cls || 'txt title', 'data-text': '', text }, layer);
    Object.assign(e.style, { position: 'absolute', left: (o.left ?? S.l) + 'px', width: (o.width ?? S.w) + 'px',
      whiteSpace: o.pre ? 'pre' : 'normal', fontSize: (o.size || 80) + 'px', lineHeight: 1.08, textAlign: o.align || 'left',
      color: o.colour || T().ink, background: o.bare ? 'none' : 'var(--paper)', boxShadow: o.bare ? 'none' : '0 0 0 14px var(--paper)' });
    if (o.above) o.bottom = o.above.offsetTop - 26;
    e.style.top = (o.bottom != null ? o.bottom - e.offsetHeight : o.top) + 'px';
    return e;
  }
  const IN = (tl, el, at) => tl.from(el, { opacity: 0, y: 26, duration: M().reveal_s, ease: 'power2.out' }, at);
  const OUT = (tl, el, at) => tl.to(el, { opacity: 0, duration: M().reveal_s * 0.6 }, at);
  const hidden = (tl, el, t) => tl.set(el, { opacity: 0 }, t.start);   // for elements faded in with tl.to
  const card = (layer, ctx, text) => C.sourceCard(layer, { ctx, text, left: S.l, width: S.w, bottom: 1920 - CAP });
  const cardIn = (tl, c, at) => tl.fromTo(c.el, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: M().reveal_s }, at);
  const drift = (tl, svg, t, s) => SW.pushIn(tl, svg, { start: t.start, dur: t.end - t.start, scale: s || 1.06, ox: 540, oy: 860 });
  const conv = (layer, ctx, map, top) => say(layer, ctx, map.convention, { top, cls: 'sw-label', size: ctx.minPx, colour: T().slate });

  // ---------- 1. The news: India, constituencies appearing, Parliament rising into view
  SW.SCENES.s01_the_news = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const map = C.indiaMap(svg, { x: 15, y: 300, scale: 1.05, id: 'r1-map', water: false });
    ['Uttar Pradesh', 'Rajasthan', 'Madhya Pradesh', 'Maharashtra', 'Bihar', 'Karnataka', 'Tamil Nadu', 'Andhra Pradesh', 'Gujarat', 'Odisha']
      .forEach((name, i) => C.constituencyMesh(map, { state: name, seed: SW.seed('r1' + name), cell: 22, id: 'r1-m' + i }).draw(tl, t.start + 0.2 + i * 0.28, 0.5));
    drift(tl, svg, t, 1.08);
    const b = SW.el('g', {}, svg);
    const bg = SW.el('g', { transform: 'translate(90 1180) scale(0.9)' }, b);
    SW.el('rect', { x: -200, y: 610, width: 1400, height: 700, fill: T().paper }, bg);
    C.civicBuilding(bg, { id: 'r1-bldg' });
    tl.from(b, { y: 700, duration: 1.4, ease: 'power3.out' }, t.start + 1.0);
    const title = say(layer, ctx, 'MORE MPs FOR EVERY STATE?', { top: S.t, size: 96 });
    IN(tl, title, t.start + 0.1);
    ['PASSED · LOK SABHA', 'PASSED · RAJYA SABHA'].forEach((s, i) => {
      const st = say(layer, ctx, s, { top: 730 + i * 120, size: ctx.minPx, cls: 'txt tag', align: 'center', colour: T().signal_red });
      Object.assign(st.style, { boxSizing: 'border-box', left: (S.l + 40) + 'px', width: (S.w - 80) + 'px', border: `6px solid ${T().signal_red}`, padding: '6px 0', transform: `rotate(${i ? 3 : -4}deg)` });
      tl.from(st, { opacity: 0, scale: 1.7, duration: 0.3, ease: 'back.out(2)' }, t.start + 2.4 + i * 1.0);
    });
    const simple = say(layer, ctx, 'Simply explained', { top: 520, size: 72, colour: T().teal });
    IN(tl, simple, t.p(2));
  };

  // ---------- 2. The basics: more people, more MPs; then a state divided into equal areas
  SW.SCENES.s02_the_basics = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    drift(tl, svg, t);
    // p3: two real states; the one with more people has more MPs (C1, C2)
    const two = SW.el('g', {}, svg);
    const up = C.realState(two, { name: 'Uttar Pradesh', x: 60, y: 500, w: 520, h: 240, people: 60, parts: 1, seed: SW.seed('r2-up'), colour: T().paper_shade });
    const tn = C.realState(two, { name: 'Tamil Nadu', x: 640, y: 500, w: 300, h: 240, people: 22, parts: 1, seed: SW.seed('r2-tn'), colour: T().paper_shade });
    [up, tn].forEach((s, i) => { tl.set(s.cuts, { opacity: 0 }, t.start); s.draw(tl, t.p(3) + i * 0.3); s.fill(tl, t.p(3) + 0.6 + i * 0.3, 2.0); });
    const q1 = say(layer, ctx, 'More people,\nmore MPs', { top: S.t, size: 92, pre: true });
    IN(tl, q1, t.p(3) + 0.3);
    const l1 = say(layer, ctx, 'Uttar Pradesh:\n80 MPs', { top: 750, width: 440, pre: true, cls: 'sw-label', size: 56, colour: T().ochre });
    const l2 = say(layer, ctx, 'Tamil Nadu:\n39 MPs', { top: 750, left: 600, width: 288, pre: true, cls: 'sw-label', size: 56, colour: T().teal });
    IN(tl, l1, t.p(3) + 2.4); IN(tl, l2, t.p(3) + 3.0);
    const c3 = card(layer, ctx, PRS);
    cardIn(tl, c3, t.p(3) + 2.4);
    OUT(tl, [two, q1, l1, l2, c3.el], t.p(4) - 0.3);
    // p4: count everyone, then redraw the lines so each area holds about the same number of people
    const d = C.realState(svg, { name: 'Tamil Nadu', x: 140, y: 490, w: 800, h: 400, people: 120, parts: 4, seed: SW.seed('r2-div') });
    hidden(tl, d.g, t);
    tl.to(d.g, { opacity: 1, duration: 0.01 }, t.p(4));
    d.draw(tl, t.p(4));
    d.fill(tl, t.p(4) + 0.4, 2.0);
    const census = say(layer, ctx, 'Census:\ncount everyone', { top: S.t, size: 84, pre: true });
    IN(tl, census, t.p(4) + 0.2);
    const cut = t.p(4) + (t.pEnd(4) - t.p(4)) * 0.45;
    OUT(tl, census, cut - 0.4);
    d.divide(tl, cut, 2.0);
    const delim = say(layer, ctx, 'Delimitation:\nredraw the lines', { top: S.t, size: 84, pre: true });
    IN(tl, delim, cut);
    const eq = say(layer, ctx, 'About the same number of people in each area', { bottom: CAP, size: 60, colour: T().teal });
    IN(tl, eq, cut + 1.6);
    const ill2 = say(layer, ctx, 'Example\nlines', { top: S.t + 10, left: 660, width: 228, pre: true, cls: 'sw-label', size: ctx.minPx, colour: T().slate, bare: true });
    IN(tl, ill2, t.p(4) + 0.6);
  };

  // ---------- 3. The pause: the clock runs on, people grow, the seat numbers stay locked
  SW.SCENES.s03_the_pause = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const sc = 0.92, mx = 80, my = 440;
    const map = C.indiaMap(svg, { x: mx, y: my, scale: sc, id: 'r3-map', water: false });
    drift(tl, svg, t, 1.05);
    // population dots keep growing everywhere (illustrative: the same growth for every state)
    const r = SW.rng(SW.seed('r3-dots'));
    const dots = [];
    for (const name of Object.keys(SW.data.india.states)) {
      const c = map.centroid(name);
      for (let k = 0; k < 4; k++) dots.push(SW.el('circle', { cx: c.x + r.range(-22, 22), cy: c.y + r.range(-22, 22), r: 6, fill: r.pick([T().slate, T().teal, T().ink]) }, svg));
    }
    tl.from(dots, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s, stagger: { amount: (t.end - t.p(5)) * 0.8, from: 'random' } }, t.p(5) + 1.0);
    // the year runs on while the seats stay
    const yr = C.counter(layer, { ctx, left: S.l, top: S.t, value: 1976, size: 150, grouping: false });
    yr.el.style.color = T().teal;
    IN(tl, yr.el, t.p(5));
    yr.run(tl, t.p(5) + 2.4, 1976, 2026, (t.end - t.p(5)) - 3.2);
    const lab = (text, name, top, at) => {
      const c = map.centroid(name);
      const e = say(layer, ctx, text, { top, left: S.l, width: 640, cls: 'sw-label', size: 60 });
      e.style.border = `4px solid ${T().ink}`; e.style.padding = '6px 14px'; e.style.boxSizing = 'border-box';
      const ln = SW.el('path', { d: `M${S.l + 640} ${top + 40} L${c.x} ${c.y}`, stroke: T().ink, 'stroke-width': 3, fill: 'none' }, svg);
      IN(tl, e, at); tl.from(ln, { drawSVG: '0%', duration: M().reveal_s }, at + 0.2);
      return e;
    };
    const up = lab('Uttar Pradesh: 80 🔒', 'Uttar Pradesh', 620, t.p(5) + 1.6);
    const tn = lab('Tamil Nadu: 39 🔒', 'Tamil Nadu', 770, t.p(5) + 2.0);
    map.fill(tl, 'Uttar Pradesh', t.p(5) + 1.6, T().ochre);
    map.fill(tl, 'Tamil Nadu', t.p(5) + 2.0, T().teal);
    const f = C.freezeLock(svg, { x: mx, y: my, w: 1000 * sc, h: 1078 * sc, seed: SW.seed('r3-frost'), lockSize: 120 });
    f.settle(tl, t.p(5) + 3.0, 1.2);
    const c1 = card(layer, ctx, PRS);
    cardIn(tl, c1, t.p(5) + 1.2);
    const cap = say(layer, ctx, 'Seats frozen at 1971 numbers', { top: 480, size: 60 });
    IN(tl, cap, t.p(5) + 3.2);
    OUT(tl, cap, t.p(6) - 0.2);
    const why = say(layer, ctx, 'Why? To slow population growth', { top: 480, size: 60, colour: T().teal });
    IN(tl, why, t.p(6));
  };

  // ---------- 4. The problem: real states, real estimates (PRS)
  SW.SCENES.s04_the_problem = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const g = SW.el('g', {}, svg);
    const map = C.indiaMap(g, { x: 40, y: 330, scale: 1.0, id: 'r4-map', water: false });
    const gain = ['Tamil Nadu', 'Kerala'], lose = ['Uttar Pradesh', 'Bihar'];
    gain.forEach((n, i) => map.fill(tl, n, t.p(7) + 0.6 + i * 0.4, T().teal));
    lose.forEach((n, i) => map.fill(tl, n, t.p(7) + 1.4 + i * 0.4, T().ochre));
    const key = say(layer, ctx, 'Seats if they followed population:', { top: S.t, size: 64 });
    IN(tl, key, t.p(7) + 0.2);
    const k1 = say(layer, ctx, '■ fewer than this plan gives', { top: S.t + 160, cls: 'sw-label', size: 56, colour: T().teal });
    const k2 = say(layer, ctx, '■ more than this plan gives', { top: S.t + 240, cls: 'sw-label', size: 56, colour: T().ochre });
    IN(tl, k1, t.p(7) + 0.8); IN(tl, k2, t.p(7) + 1.6);
    const mid = t.p(7) + (t.pEnd(7) - t.p(7)) * 0.42;
    // then the numbers: the map moves aside and a table comes in
    tl.to(g, { scale: 0.3, x: 588, y: 290, transformOrigin: '0 0', duration: M().transition_s, ease: 'power2.inOut' }, mid);
    OUT(tl, [key, k1, k2], mid - 0.1);
    const head = say(layer, ctx, 'MPs: by population vs this plan', { top: S.t, width: 440, size: 60 });
    IN(tl, head, mid + 0.5);
    const rows = [['Tamil Nadu', 43, 59, T().teal], ['Kerala', 21, 30, T().teal], ['Uttar Pradesh', 137, 120, T().ochre], ['Bihar', 75, 60, T().ochre]];
    rows.forEach(([name, pop, plan, col], i) => {
      const top = 580 + i * 75;
      const e = say(layer, ctx, `${name}`, { top, width: 420, cls: 'sw-label', size: 56 });
      const v = say(layer, ctx, `${pop} → ${plan}`, { top, left: 548, width: 340, cls: 'sw-data', size: 56, align: 'right', colour: col });
      if (i === 0) { e.style.fontWeight = 800; v.style.fontWeight = 800; }
      IN(tl, [e, v], mid + 0.9 + i * 0.5);
    });
    cardIn(tl, card(layer, ctx, PRS + ' (estimates)'), mid + 0.6);
  };

  // ---------- 5. The new plan: +50% for everyone; same shares; 543 → about 824; one in three for women
  SW.SCENES.s05_the_new_plan = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    // p8: every state +50%: two real examples grow
    const h8 = say(layer, ctx, '+50% for every state', { top: S.t, size: 96, colour: T().teal });
    IN(tl, h8, t.p(8) + 0.2);
    const ex = [['Tamil Nadu', 39, 59], ['Uttar Pradesh', 80, 120]];
    const p8 = [h8];
    ex.forEach(([name, now, plan], i) => {
      const top = 500 + i * 220;
      const l = say(layer, ctx, name, { top, cls: 'sw-label', size: 60 });
      const bar = SW.html('div', {}, layer);
      Object.assign(bar.style, { position: 'absolute', left: S.l + 'px', top: (top + 84) + 'px', height: '64px', width: Math.round((S.w - 200) * plan / 120) + 'px',
        background: i ? T().ochre : T().teal, border: `3px solid ${T().ink}`, boxSizing: 'border-box', transformOrigin: '0 50%' });
      const n = C.counter(layer, { ctx, left: S.l + Math.round((S.w - 200) * plan / 120) + 20, top: top + 78, value: now, size: 64 });
      IN(tl, l, t.p(8) + 0.6 + i * 0.4);
      tl.fromTo(bar, { scaleX: now / plan }, { scaleX: 1, duration: 1.6, ease: 'power2.inOut' }, t.p(8) + 1.6 + i * 0.4);
      tl.from(bar, { opacity: 0, duration: 0.3 }, t.p(8) + 0.6 + i * 0.4);
      n.show(tl, t.p(8) + 0.7 + i * 0.4);
      n.run(tl, t.p(8) + 1.6 + i * 0.4, now, plan, 1.6);
      p8.push(l, bar, n.el);
    });
    const c8 = card(layer, ctx, PRS);
    cardIn(tl, c8, t.p(8) + 0.6);
    OUT(tl, [...p8, c8.el], t.p(9) - 0.25);
    // p9: a bigger cake, the same slices: Tamil Nadu's share barely moves
    const cake = C.cake(svg, { x: 540, y: 850, r: 160, shares: [0.0718, 0.25, 0.22, 0.2, 0.2582], seed: SW.seed('r5-cake') });
    hidden(tl, cake.g, t);
    tl.to(cake.g, { opacity: 1, duration: 0.01 }, t.p(9));
    cake.show(tl, t.p(9));
    const h9 = say(layer, ctx, 'A bigger cake,\nthe same slices', { top: S.t, size: 88, pre: true });
    IN(tl, h9, t.p(9) + 0.2);
    cake.mark(tl, t.p(9) + 1.2, 0);
    cake.grow(tl, t.p(9) + 2.4, 1.3, 1.6);
    const share = say(layer, ctx, "Tamil Nadu's slice: 7.18% → 7.16%", { top: 500, size: 60, cls: 'sw-label', colour: T().teal });
    IN(tl, share, t.p(9) + 3.6);
    cake.mark(tl, t.p(9) + 4.2, 0);
    OUT(tl, [cake.g, h9, share], t.p(10) - 0.25);
    // p10: the chamber grows: 543 today, about 824 after (PRS), 850 the legal maximum
    const now = C.hemicycle(svg, { cx: 540, cy: 870, r0: 100, r1: 290, n: 543 });
    const after = C.hemicycle(svg, { cx: 540, cy: 870, r0: 100, r1: 320, n: 824, colour: T().paper_shade });
    hidden(tl, [now.g, after.g], t);
    tl.to(now.g, { opacity: 1, duration: 0.01 }, t.p(10));
    now.appear(tl, t.p(10), 1.0);
    const lab = say(layer, ctx, 'Lok Sabha today: 543 seats', { top: S.t, size: 72 });
    IN(tl, lab, t.p(10) + 0.2);
    const swap = t.p(10) + 3.0;
    tl.to(now.g, { opacity: 0, duration: M().reveal_s }, swap);
    tl.to(after.g, { opacity: 1, duration: 0.01 }, swap);
    after.appear(tl, swap, 1.2);
    OUT(tl, lab, swap - 0.1);
    const lab2 = say(layer, ctx, 'About 824 seats (PRS estimate)', { top: S.t, size: 72, colour: T().teal });
    IN(tl, lab2, swap + 0.3);
    const max = say(layer, ctx, 'Legal maximum: 850', { top: S.t + 190, cls: 'sw-label', size: 56, colour: T().slate });
    IN(tl, max, swap + 1.0);
    const c10 = card(layer, ctx, 'Source: PRS Legislative Research; Wikipedia');
    const fixed = say(layer, ctx, 'Shares fixed until 2051', { top: S.t + 190, size: 60 });
    OUT(tl, max, swap + 2.4);
    IN(tl, fixed, swap + 2.6);
    hidden(tl, c10.el, t);
    cardIn(tl, c10, t.p(10) + 0.4);
    OUT(tl, [after.g, lab2, max, fixed, c10.el], t.p(11) - 0.25);
    // p11: 100 seats, a third for women
    const hundred = C.hemicycle(svg, { cx: 540, cy: 870, r0: 140, r1: 310, n: 100, dot: 17 });
    hidden(tl, hundred.g, t);
    tl.to(hundred.g, { opacity: 1, duration: 0.01 }, t.p(11));
    hundred.appear(tl, t.p(11), 0.8);
    hundred.light(tl, t.p(11) + 1.0, 1 / 3, T().teal, 1.0);
    const w = say(layer, ctx, '1 in 3 seats for women', { top: S.t, size: 88, colour: T().teal });
    IN(tl, w, t.p(11) + 0.4);
    const yrs = say(layer, ctx, 'for 15 years', { top: S.t + 200, size: 64 });
    IN(tl, yrs, t.p(11) + 1.6);
    const c11 = card(layer, ctx, 'Source: PRS Legislative Research; LawStreet Journal');
    hidden(tl, c11.el, t);
    cardIn(tl, c11, t.p(11) + 0.5);
  };

  // ---------- 6. Not yet: 2 of 2 Houses done; 14 of 28 states still to agree; then the President
  SW.SCENES.s06_not_yet = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const houses = C.checklist(layer, { ctx, left: S.l, top: S.t + 12, items: [{ text: 'Lok Sabha', done: true }, { text: 'Rajya Sabha', done: true }] });
    houses.rows.forEach((_, i) => houses.reveal(tl, i, t.p(12) + 0.1 + i * 0.4));
    const lab = say(layer, ctx, 'States: 14 of 28 must agree', { top: 520, size: 64 });
    IN(tl, lab, t.p(12) + 1.4);
    const boxes = [];
    for (let i = 0; i < 28; i++) {
      const x = 125 + (i % 14) * 54, y = 650 + Math.floor(i / 14) * 70;   // two rows of 14: the 14 needed on top
      boxes.push(SW.el('rect', { x, y, width: 46, height: 46, rx: 8, fill: T().paper, stroke: i < 14 ? T().teal : T().slate, 'stroke-width': i < 14 ? 5 : 3, 'stroke-dasharray': i < 14 ? '' : '8 6' }, svg));
    }
    tl.from(boxes, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s * 0.6, stagger: { amount: 1.2 } }, t.p(12) + 1.6);
    tl.to(boxes.slice(0, 14), { attr: { fill: T().paper_shade }, duration: 0.4, yoyo: true, repeat: 3 }, t.p(12) + 3.4);
    const pres = say(layer, ctx, 'Then the President', { top: 900, size: 64 });
    IN(tl, pres, t.p(12) + 4.4);
    OUT(tl, pres, t.p(13) - 0.2);
    const n = say(layer, ctx, 'Nothing changes yet', { top: 900, size: 72, colour: T().signal_red });
    IN(tl, n, t.p(13));
  };

  // ---------- 7. Your turn: two ideas of fairness, then the end card
  SW.SCENES.s07_your_turn = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const q = say(layer, ctx, 'Is this fair?', { top: S.t, size: 120, align: 'center', bare: true });
    IN(tl, q, t.start + 0.1);
    const s = C.balanceScale(layer, { ctx, svg, x: 540, y: 640, span: 440, labels: ['Equal for\npeople', 'Fair to\nstates'] });
    s.layout();
    s.tilt(tl, t.start + 0.5, -14, 0.9);
    s.tilt(tl, t.start + 1.5, 14, 0.9);
    s.level(tl, t.start + 2.4, 0.6);
    const endAt = Math.max(t.start + 3.0, t.end - 3.2);
    OUT(tl, [q, svg.parentNode, ...layer.querySelectorAll('.sw-label')], endAt - 0.1);
    const e = C.endCard(layer, { ctx, line: 'Full story on YouTube' });
    e.layout();
    hidden(tl, e.el, t);
    tl.to(e.el, { opacity: 1, duration: 0.01 }, endAt);
    e.show(tl, endAt);
  };
})();
