// YouTube scenes for 002-gerrymandering (storyboard/youtube.json, script v1). Landscape 1920 x 1080.
// Layout: the picture fills the left two-thirds; text lives in a right-hand column inside the safe
// zone (left 96, top 54, right 1824, bottom 1026). Every text has a lifetime [from, to].
// The 100-voter example sits on Madhya Pradesh's real outline (No invented states), labelled as an
// example; voters, lines and numbers are imagined. Its layout is built so every number on screen is
// exact: horizontal bands give Party A 11-9 in all five; vertical strips give A 20-0 twice and B
// 15-5 three times; the 40 western voters are 8 in every band (cracking) and fill two strips (packing).
(function () {
  const SW = window.SW, C = SW.components;
  const T = () => SW.tokens.colours, M = () => SW.tokens.motion;
  const CX = 1190, CW = 634, BOTTOM = 54;
  const SLOT = [0, 110, 330, 520, 690];
  const EX = 'Example only: real outline, imagined voters and lines';
  const art = (layer, ctx) => SW.svg(ctx.w, ctx.h, SW.html('div', { class: 'layer' }, layer));

  function say(layer, ctx, text, o) {
    const e = SW.html('div', { class: o.cls || 'txt title', 'data-text': '', text }, layer);
    Object.assign(e.style, { position: 'absolute', left: (o.left ?? CX) + 'px', width: (o.width ?? CW) + 'px',
      whiteSpace: o.pre ? 'pre' : 'normal', fontSize: Math.max(ctx.minPx, o.size || 64) + 'px', lineHeight: 1.12, textAlign: o.align || 'left',
      color: o.colour || T().ink, background: o.bare ? 'none' : 'var(--paper)', boxShadow: o.bare ? 'none' : '0 0 0 12px var(--paper)' });
    e.style.top = (o.top ?? SLOT[o.slot || 1]) + 'px';
    return e;
  }
  const life = (tl, el, a, b) => {
    tl.fromTo(el, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: M().reveal_s, ease: 'power2.out', immediateRender: true }, a);
    if (b != null) tl.to(el, { opacity: 0, duration: 0.3 }, b - 0.35);
    return el;
  };
  const line = (tl, layer, ctx, text, a, b, o) => life(tl, say(layer, ctx, text, o || {}), a, b);
  const label = (tl, layer, ctx, text, a, b, o) => line(tl, layer, ctx, text, a, b, Object.assign({ cls: 'sw-label', size: ctx.minPx, colour: T().slate }, o));
  const show = (tl, g, a, b) => {
    tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: true }, a);
    if (b != null) tl.to(g, { opacity: 0, duration: 0.4 }, b - 0.45);
    return g;
  };
  const name = (layer, ctx, o) => { const n = C.nameCard(layer, Object.assign({ ctx }, o)); n.el.style.width = (CW - 40) + 'px'; n.el.querySelectorAll('[data-text]').forEach((e) => { e.style.whiteSpace = 'normal'; }); return n; };
  const card = (tl, layer, ctx, text, a, b) => life(tl, C.sourceCard(layer, { ctx, text, left: CX, width: CW, bottom: BOTTOM }).el, a, b);
  const drift = (tl, el, a, b, s, ox, oy) => SW.pushIn(tl, el, { start: a, dur: b - a, scale: s || 1.04, ox: ox || 600, oy: oy || 540 });
  const exLabel = (tl, layer, ctx, a, b) => label(tl, layer, ctx, EX, a, b, { left: 110, top: 955, width: 1040 });
  const conv = (tl, layer, ctx, text, a, b) => label(tl, layer, ctx, text, a, b, { left: 110, top: 955, width: 1040 });
  const stamp = (tl, layer, ctx, text, top, at, out, rot) => {
    const st = say(layer, ctx, text, { top, left: CX + 20, width: CW - 40, size: 34, cls: 'txt tag', align: 'center', colour: T().signal_red });
    Object.assign(st.style, { boxSizing: 'border-box', border: `6px solid ${T().signal_red}`, padding: '8px 0', transform: `rotate(${rot || -3}deg)` });
    tl.from(st, { opacity: 0, scale: 1.7, duration: 0.3, ease: 'back.out(2)' }, at);
    if (out != null) tl.to(st, { opacity: 0, duration: 0.3 }, out - 0.35);
    return st;
  };

  // ---- the 100 voters on Madhya Pradesh's outline -------------------------------------------
  // returns dots with band (0-4, north to south) and strip (0-4, west to east), the two sets of
  // constituency lines, and screen positions for labels. Deterministic for a given seed.
  function voters(svg, { x, y, w, h, seed }) {
    const st = SW.data.india.states['Madhya Pradesh'];
    const g = SW.el('g', { class: 'sw-voters' }, svg);
    const probe = SW.el('path', { d: st.d }, g);
    const bb = probe.getBBox();
    probe.remove();
    const k = Math.min(w / bb.width, h / bb.height);
    const ox = x + (w - bb.width * k) / 2 - bb.x * k, oy = y + (h - bb.height * k) / 2 - bb.y * k;
    const inner = SW.el('g', { transform: `translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(${k.toFixed(4)})` }, g);
    const outline = SW.el('path', { d: st.d, fill: T().paper_shade, stroke: T().ink, 'stroke-width': 4 / k, 'stroke-linejoin': 'round' }, inner);
    const R = 12 / k;                                  // dot radius: 12 px on screen
    const step = R * 2.5;
    for (let attempt = 0; attempt < 80; attempt++) {
      const r = SW.rng(seed + attempt * 7919);
      const cand = [];
      for (let py = bb.y + step / 2; py < bb.y + bb.height; py += step) {
        for (let px = bb.x + step / 2; px < bb.x + bb.width; px += step) {
          const qx = px + r.range(-0.18, 0.18) * step, qy = py + r.range(-0.18, 0.18) * step;
          // keep a dot's whole disc inside the outline
          const ok = [[0, 0], [R * 1.6, 0], [-R * 1.6, 0], [0, R * 1.6], [0, -R * 1.6]].every(([dx, dy]) => outline.isPointInFill(new DOMPoint(qx + dx, qy + dy)));
          if (ok) cand.push({ x: qx, y: qy });
        }
      }
      if (cand.length < 140) throw new Error(`voters: only ${cand.length} places inside the outline`);
      const ys = cand.map((c) => c.y).sort((a, b) => a - b);
      const xs = cand.map((c) => c.x).sort((a, b) => a - b);
      const yq = [1, 2, 3, 4].map((i) => ys[Math.floor((ys.length * i) / 5)]);
      const X0 = xs[Math.floor(xs.length * (0.36 + 0.02 * (attempt % 5)))];
      const gap = step * 0.45;
      const bandOf = (c) => { for (let i = 0; i < 4; i++) { if (Math.abs(c.y - yq[i]) < gap) return -1; if (c.y < yq[i]) return i; } return 4; };
      const bands = [0, 1, 2, 3, 4].map(() => ({ west: [], east: [] }));
      cand.forEach((c) => {
        const b = bandOf(c);
        if (b < 0 || Math.abs(c.x - X0) < gap) return;
        bands[b][c.x < X0 ? 'west' : 'east'].push(c);
      });
      SW._vdbg = `cand ${cand.length} ` + bands.map((b) => b.west.length + '/' + b.east.length).join(' ');
      if (bands.some((b) => b.west.length < 8 || b.east.length < 12)) continue;
      const pick = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.range(0, i + 1 - 1e-9)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
      const dots = [];
      bands.forEach((b, i) => {
        pick(b.west, 8).forEach((c) => dots.push({ ...c, band: i, west: true }));
        pick(b.east, 12).forEach((c) => dots.push({ ...c, band: i, west: false }));
      });
      const west = dots.filter((d) => d.west).sort((a, b) => a.x - b.x);
      const east = dots.filter((d) => !d.west).sort((a, b) => a.x - b.x);
      west.forEach((d, i) => { d.strip = i < 20 ? 0 : 1; });
      east.forEach((d, i) => { d.strip = 2 + Math.floor(i / 20); });
      if (east[19].x === east[20].x || east[39].x === east[40].x || west[19].x === west[20].x) continue;
      // every band needs a voter in each eastern strip (Party A's 15 eastern voters: one per cell)
      let full = true;
      for (let b = 0; b < 5 && full; b++) for (let s = 2; s < 5; s++) if (!dots.some((d) => d.band === b && d.strip === s)) full = false;
      if (!full) { SW._vdbg += ' notfull'; continue; }
      for (let b = 0; b < 5; b++) for (let s = 2; s < 5; s++) dots.find((d) => d.band === b && d.strip === s).aEast = true;
      dots.forEach((d) => { d.partyA = d.west || !!d.aEast; });

      // counts the scenes print: assert them, so a wrong number can never render
      const count = (f) => dots.filter(f).length;
      for (let i = 0; i < 5; i++) {
        if (count((d) => d.band === i) !== 20 || count((d) => d.strip === i) !== 20) throw new Error('voters: groups are not 20');
        if (count((d) => d.band === i && d.partyA) !== 11) throw new Error('voters: band is not 11-9');
        if (count((d) => d.band === i && d.west) !== 8) throw new Error('voters: band is not 8 of 20');
        if (count((d) => d.strip === i && d.partyA) !== (i < 2 ? 20 : 5)) throw new Error('voters: strip count wrong');
      }
      if (count((d) => d.partyA) !== 55) throw new Error('voters: Party A is not 55');

      SW._vcount = (SW._vcount || 0) + 1;
      const clipId = `vc-${seed}-${SW._vcount}`;
      const clip = SW.el('clipPath', { id: clipId }, SW.defs(svg));
      SW.el('path', { d: st.d }, clip);
      const shadeG = SW.el('g', { 'clip-path': `url(#${clipId})` }, inner);
      const linesG = SW.el('g', { 'clip-path': `url(#${clipId})` }, inner);
      const mk = (d) => SW.el('path', { d, fill: 'none', stroke: T().ink, 'stroke-width': 6 / k, 'stroke-linecap': 'round', 'stroke-dasharray': `${16 / k} ${10 / k}` }, linesG);
      const L = bb.x - 10, Rt = bb.x + bb.width + 10, Tp = bb.y - 10, Bt = bb.y + bb.height + 10;
      const hLines = yq.map((yy) => mk(`M${L} ${yy}L${Rt} ${yy}`));
      const vx = [(west[19].x + west[20].x) / 2, (west[39].x + east[0].x) / 2, (east[19].x + east[20].x) / 2, (east[39].x + east[40].x) / 2];
      const vLines = vx.map((xx) => mk(`M${xx} ${Tp}L${xx} ${Bt}`));
      [...hLines, ...vLines].forEach((l) => l.setAttribute('opacity', 0));
      const xs5 = [bb.x - 10, ...vx, bb.x + bb.width + 10], ys5 = [bb.y - 10, ...yq, bb.y + bb.height + 10];
      const vShade = [0, 1, 2, 3, 4].map((i) => SW.el('rect', { x: xs5[i], y: bb.y - 10, width: xs5[i + 1] - xs5[i], height: bb.height + 20, fill: T().paper, opacity: 0 }, shadeG));
      const hShade = [0, 1, 2, 3, 4].map((i) => SW.el('rect', { x: bb.x - 10, y: ys5[i], width: bb.width + 20, height: ys5[i + 1] - ys5[i], fill: T().paper, opacity: 0 }, shadeG));
      const dotG = SW.el('g', {}, inner);
      dots.forEach((d) => { d.el = SW.el('circle', { cx: d.x.toFixed(2), cy: d.y.toFixed(2), r: R, fill: T().paper, stroke: T().ink, 'stroke-width': 1.5 / k }, dotG); });
      const scr = (px, py) => ({ x: ox + px * k, y: oy + py * k });
      const stripX = [0, 1, 2, 3, 4].map((s) => { const ds = dots.filter((d) => d.strip === s); return scr(ds.reduce((a, d) => a + d.x, 0) / 20, 0).x; });
      const bandY = [0, 1, 2, 3, 4].map((b) => { const ds = dots.filter((d) => d.band === b); return scr(0, ds.reduce((a, d) => a + d.y, 0) / 20).y; });
      return {
        g, inner, dots, outline, hLines, vLines, stripX, bandY, vShade, hShade,
        top: scr(0, bb.y).y, bottom: scr(0, bb.y + bb.height).y, left: scr(bb.x, 0).x, right: scr(bb.x + bb.width, 0).x,
        appear(tl, at, dur) { tl.from(dots.map((d) => d.el), { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s * 0.6, stagger: { amount: dur || 1.4, from: 'random' } }, at); },
        colour(tl, at, fn) { dots.forEach((d) => tl.to(d.el, { attr: { fill: fn(d) }, duration: M().reveal_s, ease: 'power1.inOut' }, at)); },
        lines(tl, at, set, on, dur) { tl.fromTo(set, { opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0, duration: dur || 0.6, stagger: on ? 0.25 : 0, immediateRender: false }, at); },
        // tint constituencies (rects from vShade / hShade) with a winner's colour; null clears
        shade(tl, at, set, colour, dur) { tl.to(set, { attr: { fill: colour || T().paper }, opacity: colour ? 0.32 : 0, duration: dur || 0.6 }, at); },
        dim(tl, at, fn, o) { tl.to(dots.filter(fn).map((d) => d.el), { opacity: o == null ? 0.25 : o, duration: 0.5 }, at); },
      };
    }
    throw new Error('voters: no layout found ' + SW._vdbg);
  }
  const A = () => T().teal, B = () => T().ochre;
  const VBOX = { x: 110, y: 150, w: 1000, h: 760 };

  // ---------- 1. Introduction (p1-16)
  SW.SCENES.s01_intro = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const v = voters(svg, Object.assign({ seed: SW.seed('gm-voters') }, VBOX));
    v.appear(tl, t.start + 0.2, 1.4);
    v.colour(tl, t.p(2), (d) => (d.partyA ? A() : B()));
    exLabel(tl, layer, ctx, t.start + 0.5, null);
    drift(tl, v.g, t.start, t.end, 1.04);
    // vote bar
    const bar = SW.html('div', {}, layer);
    Object.assign(bar.style, { position: 'absolute', left: CX + 'px', top: '120px', width: CW + 'px', height: '64px', border: `4px solid ${T().ink}`, boxSizing: 'border-box', display: 'flex' });
    const a = SW.html('div', {}, bar), b = SW.html('div', {}, bar);
    Object.assign(a.style, { width: '55%', background: A() });
    Object.assign(b.style, { width: '45%', background: B() });
    life(tl, bar, t.p(2), t.p(9));
    tl.from(b, { scaleX: 0, transformOrigin: '0 50%', duration: 0.6 }, t.p(3));
    tl.from(a, { scaleX: 0, transformOrigin: '0 50%', duration: 0.6 }, t.p(2));
    label(tl, layer, ctx, 'Party A · 55%', t.p(2), t.p(9), { top: 210, colour: A(), cls: 'sw-data', size: 48 });
    label(tl, layer, ctx, 'Party B · 45%', t.p(3), t.p(9), { top: 280, colour: B(), cls: 'sw-data', size: 48 });
    line(tl, layer, ctx, 'Seats: B 3 · A 2', t.p(5), t.p(9), { slot: 3, size: 72, colour: B() });
    ['Votes changed?', 'Counted differently?'].forEach((q, i) => {
      const e = line(tl, layer, ctx, q, t.p(7 + i), t.p(11), { slot: 1, top: 120 + i * 110, size: 56 });
      const x = SW.html('div', { class: 'sw-underline' }, e);
      Object.assign(x.style, { top: '50%', bottom: 'auto', left: '-2%', width: '80%', height: '8px' });
      tl.from(x, { scaleX: 0, duration: 0.4 }, t.p(9));
    });
    v.lines(tl, t.p(11), v.vLines, true, 0.8);
    v.shade(tl, t.p(11) + 0.8, v.vShade.slice(0, 2), A());
    v.shade(tl, t.p(11) + 1.2, v.vShade.slice(2), B());
    line(tl, layer, ctx, 'The boundaries', t.p(11), t.p(14), { slot: 2, size: 72, colour: T().signal_red });
    line(tl, layer, ctx, 'GERRYMANDERING', t.p(14), null, { slot: 2, size: 76 });
    line(tl, layer, ctx, 'Are politicians winning voters, or choosing them?', t.p(16), null, { slot: 3, size: 52 });
  };

  // ---------- 2. What exactly is gerrymandering? (p17-31)
  SW.SCENES.s02_what_is_it = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const v = voters(svg, Object.assign({ seed: SW.seed('gm-voters') }, VBOX));
    v.appear(tl, t.p(18), 1.4);
    exLabel(tl, layer, ctx, t.p(18), null);
    line(tl, layer, ctx, '100 voters', t.p(18), t.p(21), { slot: 1, size: 64 });
    v.lines(tl, t.p(19), v.hLines, true);
    line(tl, layer, ctx, '5 constituencies of 20', t.p(19), t.p(21), { slot: 2, size: 56 });
    line(tl, layer, ctx, '1 constituency, 1 representative', t.p(20), t.p(21), { slot: 3, size: 44, colour: T().slate });
    line(tl, layer, ctx, 'Population, geography, administrative boundaries, accessibility', t.p(21), t.p(24), { slot: 1, size: 48 });
    line(tl, layer, ctx, 'Who holds the pen?', t.p(22), t.p(24), { slot: 3, size: 60, colour: T().signal_red });
    v.colour(tl, t.p(24), (d) => (d.partyA ? A() : B()));
    label(tl, layer, ctx, 'Votes: A 55 · B 45', t.p(24), null, { top: 120, cls: 'sw-data', size: 48 });
    v.lines(tl, t.p(25), v.hLines, false, 0.4);
    v.lines(tl, t.p(25) + 0.4, v.vLines.slice(0, 2), true);
    v.shade(tl, t.p(25) + 1.0, v.vShade.slice(0, 2), A());
    label(tl, layer, ctx, 'A wins 2: 20–0, 20–0', t.p(25), t.p(27), { top: 200, cls: 'sw-data', size: 40, colour: A() });
    v.lines(tl, t.p(26), v.vLines.slice(2), true);
    v.shade(tl, t.p(26) + 1.0, v.vShade.slice(2), B());
    label(tl, layer, ctx, 'B wins 3: 15 vs 5 each', t.p(26), t.p(27), { top: 260, cls: 'sw-data', size: 40, colour: B() });
    line(tl, layer, ctx, 'Two seats for A, by huge margins', t.p(27), t.p(28), { slot: 2, size: 52 });
    line(tl, layer, ctx, 'Seats: B 3 · A 2', t.p(28), null, { slot: 2, size: 72, colour: B() });
    line(tl, layer, ctx, 'with 45% of the votes', t.p(28), null, { slot: 3, size: 48, colour: T().slate });
    line(tl, layer, ctx, 'Same votes. Different seats.', t.p(30), null, { slot: 4, size: 52, colour: T().signal_red });
  };

  // ---------- 3. Packing and cracking (p32-55)
  SW.SCENES.s03_packing_cracking = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const v = voters(svg, Object.assign({ seed: SW.seed('gm-voters') }, { x: 90, y: 150, w: 880, h: 760 }));
    v.appear(tl, t.start + 0.2, 1.0);
    v.colour(tl, t.start + 0.1, (d) => (d.west ? B() : T().slate));
    exLabel(tl, layer, ctx, t.start, null);
    line(tl, layer, ctx, 'PACKING', t.p(33), t.p(42), { slot: 1, size: 76 });
    line(tl, layer, ctx, 'Concentrate their voters', t.p(35), t.p(42), { slot: 2, size: 48, colour: T().slate });
    label(tl, layer, ctx, 'Opposition: 40 of 100', t.p(36), t.p(42), { top: 420, cls: 'sw-data', size: 44, colour: B() });
    v.lines(tl, t.p(37), v.vLines.slice(0, 2), true);
    v.shade(tl, t.p(38), v.vShade.slice(0, 2), B());
    v.shade(tl, t.p(42), v.vShade.slice(0, 2), null, 0.4);
    label(tl, layer, ctx, '2 seats: 20 of 20 each', t.p(38), t.p(42), { top: 490, cls: 'sw-data', size: 40, colour: B() });
    line(tl, layer, ctx, 'Little influence anywhere else', t.p(40), t.p(42), { slot: 4, size: 44 });
    v.lines(tl, t.p(42), v.vLines.slice(0, 2), false, 0.4);
    line(tl, layer, ctx, 'CRACKING', t.p(42), t.p(49), { slot: 1, size: 76 });
    line(tl, layer, ctx, 'Divide their voters', t.p(43), t.p(49), { slot: 2, size: 48, colour: T().slate });
    v.lines(tl, t.p(45), v.hLines, true);
    v.bandY.forEach((y, b) => life(tl, say(layer, ctx, '8 of 20', { left: 985, width: 190, top: y - ctx.minPx * 0.6, size: ctx.minPx, cls: 'sw-data', colour: B(), bare: true, pre: true }), t.p(46) + b * 0.3, t.p(49)));
    line(tl, layer, ctx, 'A minority everywhere: no seats', t.p(47), t.p(49), { slot: 4, size: 44 });
    v.shade(tl, t.p(47), v.hShade, T().slate);
    v.shade(tl, t.p(49), v.hShade, null, 0.4);
    v.lines(tl, t.p(49), v.hLines, false, 0.4);
    line(tl, layer, ctx, 'Packing: concentrate', t.p(50), null, { slot: 1, size: 56 });
    line(tl, layer, ctx, 'Cracking: divide', t.p(51), null, { slot: 2, size: 56 });
    line(tl, layer, ctx, 'Not one vote changed', t.p(54), null, { slot: 3, size: 56, colour: T().signal_red });
    v.lines(tl, t.p(54), v.vLines, true, 0.5);
    v.lines(tl, t.p(55), v.vLines, false, 0.5);
    v.lines(tl, t.p(55) + 0.5, v.hLines, true, 0.5);
    card(tl, layer, ctx, 'Source: Wikipedia, “Gerrymandering” (definitions)', t.p(33), null);
  };

  // ---------- 4. Where the word came from (p56-63)
  SW.SCENES.s04_origin = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const mg = SW.el('g', {}, svg);
    const ma = C.placeMap(mg, { name: 'Massachusetts', x: 60, y: 120, w: 1080, h: 760, id: 'g4-ma' });
    ma.fill(tl, t.p(57), T().teal);
    show(tl, mg, t.start, t.p(58) + 1);
    conv(tl, layer, ctx, ma.convention, t.start, t.p(58) + 1);
    line(tl, layer, ctx, 'Massachusetts, 1812', t.start + 0.3, t.p(58), { slot: 1, size: 64 });
    life(tl, name(layer, ctx, { left: CX, top: 260, name: 'Elbridge Gerry', role: 'Governor of Massachusetts' }).el, t.p(57), t.p(58));
    label(tl, layer, ctx, '11 February 1812 · plan signed', t.p(57), t.p(59), { top: 470, cls: 'sw-data', size: 44 });
    // the cartoon: Boston Gazette, 26 March 1812 (public domain; scenes/assets/licences.json)
    const frame = SW.html('div', {}, layer);
    Object.assign(frame.style, { position: 'absolute', left: '230px', top: '70px', width: '700px', height: '820px', overflow: 'hidden', border: `4px solid ${T().ink}`, background: T().paper });
    const img = SW.html('div', {}, frame);
    const s = 1.84;   // crop: x 100-480, y 55-500 of the 800 x 1130 page
    Object.assign(img.style, { position: 'absolute', left: (-100 * s) + 'px', top: (-55 * s) + 'px', width: (800 * s) + 'px', height: (1130 * s) + 'px',
      backgroundImage: 'url(episode/assets/gerrymander_1812.jpg)', backgroundSize: '100% 100%' });
    show(tl, frame, t.p(58), t.p(61));
    SW.pushIn(tl, img, { start: t.p(58), dur: t.p(61) - t.p(58), scale: 1.06, ox: 400, oy: 300 });
    label(tl, layer, ctx, 'Boston Gazette, 26 March 1812', t.p(58), t.p(61), { left: 230, top: 910, width: 700 });
    line(tl, layer, ctx, '26 March 1812 · Boston Gazette', t.p(58), t.p(59), { slot: 1, size: 52 });
    line(tl, layer, ctx, 'GERRY + SALAMANDER', t.p(59), t.p(61), { slot: 1, size: 64 });
    line(tl, layer, ctx, '= GERRY-MANDER', t.p(59) + 1.2, t.p(61), { slot: 2, size: 72, colour: T().signal_red });
    // State Senate: 29 of 40 seats (History.com)
    const gg = SW.el('g', {}, svg);
    const grid = C.seatGrid(gg, { x: 260, y: 330, cols: 10, rows: 4, r: 22, gap: 66, id: 'g4-senate' });
    show(tl, gg, t.p(61), null);
    grid.appear(tl, t.p(61), 0.8);
    grid.light(tl, t.p(61) + 1.0, 29 / 40, T().teal);
    label(tl, layer, ctx, 'Massachusetts State Senate, 1812', t.p(61), null, { left: 260, top: 230, width: 800 });
    line(tl, layer, ctx, '29 of 40 seats with about 49% of the vote', t.p(61), null, { slot: 1, size: 52 });
    label(tl, layer, ctx, 'Figures: History.com', t.p(61), null, { top: 300 });
    line(tl, layer, ctx, 'Gerry lost the 1812 governor’s race to Caleb Strong', t.p(62), null, { slot: 3, size: 46 });
    card(tl, layer, ctx, 'Source: Library of Congress; History.com', t.p(57), null);
  };

  // ---------- 5. Real-world examples (p64-81)
  SW.SCENES.s05_examples = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const ng = SW.el('g', {}, svg);
    const nc = C.placeMap(ng, { name: 'North Carolina', x: 60, y: 150, w: 1080, h: 720, id: 'g5-nc' });
    show(tl, ng, t.start, t.p(70));
    nc.fill(tl, t.p(67), T().teal);
    conv(tl, layer, ctx, nc.convention, t.start, t.p(70));
    line(tl, layer, ctx, 'Real-world examples', t.start + 0.2, t.p(66), { slot: 1, size: 60 });
    line(tl, layer, ctx, 'United States', t.p(66), t.p(68), { slot: 1, size: 60 });
    line(tl, layer, ctx, 'North Carolina', t.p(67), t.p(70), { slot: 2, size: 56 });
    label(tl, layer, ctx, '2011 · districts redrawn after the 2010 census', t.p(68), t.p(70), { top: 470, cls: 'sw-data', size: 40 });
    line(tl, layer, ctx, 'Did race decide where voters belonged?', t.p(69), t.p(70), { slot: 4, size: 44 });
    const d1 = C.documentCard(layer, { ctx, left: 120, top: 130, width: 940, kicker: 'US Supreme Court · 22 May 2017', title: 'Cooper v. Harris', lines: 2, clause: 'Congressional Districts 1 and 12' });
    const d2 = C.documentCard(layer, { ctx, left: 120, top: 560, width: 940, kicker: 'US Supreme Court · 5 June 2017', title: 'North Carolina v. Covington', lines: 2, clause: 'State legislative districts drawn in 2011' });
    life(tl, d1.el, t.p(70), t.p(73));
    life(tl, d2.el, t.p(70) + 1.2, t.p(73));
    line(tl, layer, ctx, 'Racial gerrymanders: rulings affirmed', t.p(71), t.p(73), { slot: 1, size: 52 });
    stamp(tl, layer, ctx, 'AFFIRMED', 380, t.p(71) + 0.5, t.p(73), -4);
    line(tl, layer, ctx, 'A constitutional issue', t.p(72), t.p(73), { slot: 4, size: 44, colour: T().slate });
    card(tl, layer, ctx, 'Source: Supreme Court of the United States', t.p(68), t.p(73));
    // Malaysia
    const mg = SW.el('g', {}, svg);
    const my = C.placeMap(mg, { name: 'Malaysia', x: 60, y: 70, w: 1080, h: 480, id: 'g5-my' });
    show(tl, mg, t.p(73), null);
    my.fill(tl, t.p(73) + 0.6, T().teal);
    drift(tl, mg, t.p(73), t.end, 1.03);
    conv(tl, layer, ctx, my.convention, t.p(73), null);
    line(tl, layer, ctx, 'Malaysia · 2013', t.p(73), t.p(76), { slot: 1, size: 60 });
    const bars = C.shareBars(layer, { ctx, left: 120, top: 680, width: 1000, max: 100, barH: 34, rowGap: 110,
      rows: [{ label: 'Votes', a: 47.4, b: 50.9 }, { label: 'Seats', a: 59.9, b: 40.1 }], colours: [T().teal, T().ochre] });
    life(tl, bars.el, t.p(74), null);
    bars.grow(tl, t.p(74));
    label(tl, layer, ctx, 'Teal: Barisan Nasional · Ochre: opposition', t.p(74), null, { left: 120, top: 590, width: 1000 });
    line(tl, layer, ctx, 'Barisan Nasional: about 47% of votes, 133 of 222 seats (about 60%)', t.p(74), t.p(76), { slot: 2, size: 44 });
    line(tl, layer, ctx, 'Opposition: about 51% of votes, 89 seats', t.p(75), t.p(76), { slot: 4, size: 44, colour: T().ochre });
    life(tl, name(layer, ctx, { left: CX, top: 110, name: 'Kai Ostwald', role: 'Political scientist' }).el, t.p(76), t.p(79));
    line(tl, layer, ctx, 'Constituencies of very different sizes', t.p(76), t.p(79), { slot: 2, size: 44 });
    line(tl, layer, ctx, '−4% in votes → +20% in seats', t.p(77), t.p(79), { slot: 3, size: 52, colour: T().signal_red });
    line(tl, layer, ctx, 'Majority of votes ≠ majority of seats', t.p(80), null, { slot: 2, size: 56 });
    card(tl, layer, ctx, 'Source: Wikipedia; Khoo Boo Teik (IDE-JETRO)', t.p(74), t.p(76));
    card(tl, layer, ctx, 'Source: Kai Ostwald, via LoyarBurok / New Mandala', t.p(76), t.p(79));
  };

  // ---------- 6. Why India is discussing this now (p82-107)
  SW.SCENES.s06_india = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const g = SW.el('g', {}, svg);
    const map = C.indiaMap(g, { x: 150, y: 66, scale: 0.88, id: 'g6-map', water: false });
    show(tl, g, t.start, t.p(105));
    conv(tl, layer, ctx, map.convention, t.start, t.p(105));
    drift(tl, g, t.start, t.p(105), 1.04);
    line(tl, layer, ctx, 'India', t.start + 0.2, t.p(84), { slot: 1, size: 72 });
    ['Uttar Pradesh', 'Madhya Pradesh', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Kerala'].forEach((n, i) =>
      C.constituencyMesh(map, { state: n, seed: SW.seed('g6' + n), cell: 18, id: 'g6-m' + i }).draw(tl, t.p(85) + 0.3 + i * 0.3, 0.8));
    line(tl, layer, ctx, 'DELIMITATION', t.p(84), t.p(86), { slot: 1, size: 72 });
    line(tl, layer, ctx, 'Redrawing constituency boundaries on the census', t.p(85), t.p(86), { slot: 2, size: 48 });
    label(tl, layer, ctx, 'Constituency lines: illustrative', t.p(85), t.p(86), { top: 520 });
    const tz = C.timeline(layer, { ctx, left: CX + 20, top: 260, width: CW - 40, items: [{ label: '1971', sub: 'Census' }, { label: '1976', sub: 'Frozen' }, { label: '2001', sub: 'Extended' }] });
    life(tl, tz.el, t.p(87), t.p(91));
    tz.draw(tl, t.p(87));
    tz.reveal(tl, 0, t.p(87));
    tz.reveal(tl, 1, t.p(88));
    tz.reveal(tl, 2, t.p(89));
    line(tl, layer, ctx, 'Seats between states', t.p(86), t.p(91), { slot: 1, size: 56 });
    line(tl, layer, ctx, 'Frozen until the first census after 2026', t.p(89), t.p(91), { slot: 4, size: 40, colour: T().slate });
    line(tl, layer, ctx, 'Seats by today’s population, or protect the states that slowed their growth?', t.p(92), t.p(95), { slot: 1, size: 48 });
    ['Kerala', 'Tamil Nadu', 'Karnataka'].forEach((n, i) => map.fill(tl, n, t.p(95) + i * 0.25, T().teal));
    line(tl, layer, ctx, 'Kerala · Tamil Nadu · Karnataka', t.p(95), t.p(97), { slot: 1, size: 52, colour: T().teal });
    line(tl, layer, ctx, 'Worried about their political influence', t.p(96), t.p(97), { slot: 2, size: 44 });
    life(tl, name(layer, ctx, { left: CX, top: 110, name: 'Siddaramaiah', role: 'Chief Minister of Karnataka, March 2025' }).el, t.p(97), t.p(98));
    line(tl, layer, ctx, 'Joined Tamil Nadu’s coalition on delimitation', t.p(97), t.p(98), { slot: 3, size: 44 });
    card(tl, layer, ctx, 'Source: Deccan Herald', t.p(97), t.p(98));
    line(tl, layer, ctx, 'Introduced 30 November 2026', t.p(99), t.p(101), { slot: 1, size: 52 });
    label(tl, layer, ctx, 'Passed both Houses', t.p(100), t.p(101), { top: 230, cls: 'sw-data', size: 40 });
    stamp(tl, layer, ctx, 'LOK SABHA · 1 DEC', 300, t.p(100), t.p(101), -2);
    stamp(tl, layer, ctx, 'RAJYA SABHA · 3 DEC', 450, t.p(100) + 1.4, t.p(101), 2);
    line(tl, layer, ctx, '+50% seats for every state', t.p(101), t.p(103), { slot: 1, size: 56 });
    line(tl, layer, ctx, 'Shares unchanged until 2051', t.p(101) + 1.5, t.p(103), { slot: 2, size: 52, colour: T().teal });
    line(tl, layer, ctx, 'Lines within states: 2011 census, if in force now', t.p(102), t.p(103), { slot: 3, size: 44 });
    card(tl, layer, ctx, 'Source: PRS Legislative Research', t.p(86), t.p(91));
    card(tl, layer, ctx, 'Source: PRS Legislative Research', t.p(99), t.p(105));
    line(tl, layer, ctx, 'Not simply north gains, south loses', t.p(103), t.p(105), { slot: 1, size: 52 });
    line(tl, layer, ctx, 'Relative shares preserved', t.p(104), t.p(105), { slot: 2, size: 48, colour: T().teal });
    // the gap: Karnataka 28 -> 42, Uttar Pradesh 80 -> 120
    const bars = C.shareBars(layer, { ctx, left: 140, top: 360, width: 980, max: 120, barH: 44, rowGap: 190,
      rows: [{ label: 'Karnataka', a: 28, b: 42 }, { label: 'Uttar Pradesh', a: 80, b: 120 }], colours: [T().slate, T().ochre] });
    life(tl, bars.el, t.p(105), t.p(106));
    bars.grow(tl, t.p(105) + 0.2);
    label(tl, layer, ctx, 'Slate: seats today · Ochre: after +50%', t.p(105), t.p(106), { left: 140, top: 260, width: 980 });
    line(tl, layer, ctx, 'Karnataka 28 → 42', t.p(105), t.p(106), { slot: 1, size: 52 });
    line(tl, layer, ctx, 'Uttar Pradesh 80 → 120', t.p(105) + 0.6, t.p(106), { top: 190, size: 52 });
    line(tl, layer, ctx, 'Gap: 52 → 78 seats', t.p(105) + 2, t.p(106), { top: 330, size: 64, colour: T().signal_red });
    card(tl, layer, ctx, 'Source: The News Minute (Siddaramaiah, 27 Nov 2026)', t.p(105), t.p(106));
    // inside a state: the open question
    const g2 = SW.el('g', {}, svg);
    const mpc = SW.data.india.states['Madhya Pradesh'].c, ZS = 2.6;
    const st = C.indiaMap(g2, { x: 600 - mpc[0] * ZS, y: 520 - mpc[1] * ZS, scale: ZS, id: 'g6-zoom', water: false });
    C.constituencyMesh(st, { state: 'Madhya Pradesh', seed: SW.seed('g6-zoom'), cell: 16, id: 'g6-zm' }).draw(tl, t.p(106) + 0.4, 1.2);
    st.fill(tl, 'Madhya Pradesh', t.p(106), T().paper_shade, 0.4);
    show(tl, g2, t.p(106), null);
    label(tl, layer, ctx, 'Constituency lines: illustrative', t.p(106), null, { left: 110, top: 955, width: 1040 });
    line(tl, layer, ctx, 'How will the lines inside each state be drawn?', t.p(106), null, { slot: 1, size: 52 });
    line(tl, layer, ctx, 'Which data? Which communities?', t.p(106) + 2, null, { slot: 2, size: 44, colour: T().slate });
  };

  // ---------- 7. Delimitation vs gerrymandering (p108-118)
  SW.SCENES.s07_not_the_same = function (tl, ctx, layer, t) {
    const cols = [['DELIMITATION', 'Necessary · follows population', T().teal], ['GERRYMANDERING', 'Deliberate · for advantage', T().signal_red]];
    cols.forEach(([h, s, c], i) => {
      line(tl, layer, ctx, h, t.p(i ? 112 : 110), t.p(114), { left: 110 + i * 560, width: 520, top: 260, size: 56, colour: c });
      line(tl, layer, ctx, s, t.p(i ? 112 : 111), t.p(114), { left: 110 + i * 560, width: 520, top: 360, size: 40, colour: T().slate });
    });
    line(tl, layer, ctx, 'NOT THE SAME', t.p(109), t.p(114), { slot: 1, size: 64 });
    line(tl, layer, ctx, 'Delimitation ≠ gerrymandering', t.p(113), t.p(114), { slot: 3, size: 52, colour: T().teal });
    line(tl, layer, ctx, 'How fairly are the lines drawn?', t.p(114), null, { left: 110, width: 1000, top: 130, size: 56 });
    const ck = C.checklist(layer, { ctx, left: 110, top: 300, items: [
      { text: 'Population, geography, boundaries?' }, { text: 'Communities represented fairly?' },
      { text: 'Can the public examine the maps?' }, { text: 'Independent of political pressure?' }] });
    [115, 116, 117, 118].forEach((p, i) => ck.reveal(tl, i, t.p(p)));
  };

  // ---------- 8. Conclusion (p119-128)
  SW.SCENES.s08_conclusion = function (tl, ctx, layer, t) {
    const svg = art(layer, ctx);
    const v = voters(svg, Object.assign({ seed: SW.seed('gm-voters') }, VBOX));
    v.appear(tl, t.start + 0.2, 1.2);
    v.colour(tl, t.start, () => T().slate);
    exLabel(tl, layer, ctx, t.start, t.pEnd(128));
    line(tl, layer, ctx, 'People choose their representatives', t.p(120), t.p(122), { slot: 1, size: 52 });
    v.lines(tl, t.p(122), [v.vLines[1]], true, 1.4);
    line(tl, layer, ctx, 'One line on a map', t.p(122), t.p(124), { slot: 1, size: 56 });
    v.dim(tl, t.p(123), (d) => d.strip !== 0 && d.strip !== 1, 0.3);
    v.lines(tl, t.p(123), [v.vLines[0]], true, 1.0);
    line(tl, layer, ctx, 'Who is represented? Who has a voice?', t.p(123), t.p(126), { slot: 2, size: 48 });
    line(tl, layer, ctx, 'Drawn to represent the people, or to decide the election?', t.p(126), t.pEnd(128), { slot: 1, size: 52 });
    line(tl, layer, ctx, 'The map is drawn before the vote.', t.p(128), t.pEnd(128), { slot: 3, size: 60, colour: T().signal_red });
    const e = C.endCard(layer, { ctx, line: 'Sources in the description' });
    const bg = SW.html('div', {}, layer);
    Object.assign(bg.style, { position: 'absolute', left: 0, top: 0, width: ctx.w + 'px', height: ctx.h + 'px', background: 'var(--paper)' });
    layer.appendChild(e.el);
    e.layout();
    tl.set(bg, { opacity: 0 }, 0);
    tl.to(bg, { opacity: 1, duration: 0.5 }, t.pEnd(128) + 0.1);
    tl.set(e.el, { opacity: 0 }, 0);
    tl.set(e.el, { opacity: 1 }, t.pEnd(128) + 0.4);
    e.show(tl, t.pEnd(128) + 0.4);
  };
})();
