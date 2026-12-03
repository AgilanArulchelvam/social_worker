// Illustrated motifs (ARCHITECTURE.md §7a): the freeze lock, a balance scale, a cutaway school and
// two invented states. All seeded, all drawn in ink on paper, none tied to a real place.
(function () {
  const SW = window.SW;
  const C = (SW.components = SW.components || {});
  const M = () => SW.tokens.motion;
  const T = () => SW.tokens.colours;
  const line = (w) => ({ stroke: T().ink, 'stroke-width': w || 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });

  // ---- freeze lock: frost crystals spread over an area, then a padlock snaps shut in the middle
  C.freezeLock = function (parent, { x, y, w, h, seed = 1, lockSize = 120 }) {
    const g = SW.el('g', { class: 'sw-freeze', transform: `translate(${x} ${y})` }, parent);
    const r = SW.rng(seed);
    const frost = SW.el('g', {}, g);
    SW.el('rect', { x: 0, y: 0, width: w, height: h, fill: T().paper, opacity: 0.35 }, frost);
    const crystals = [];
    const n = Math.round((w * h) / 26000);
    for (let i = 0; i < n; i++) {
      const cx = r.range(0, w), cy = r.range(0, h), s = r.range(10, 26), rot = r.range(0, 60);
      let d = '';
      for (let k = 0; k < 3; k++) {
        const a = ((rot + k * 60) * Math.PI) / 180, dx = Math.cos(a) * s, dy = Math.sin(a) * s;
        d += `M${(cx - dx).toFixed(1)} ${(cy - dy).toFixed(1)}L${(cx + dx).toFixed(1)} ${(cy + dy).toFixed(1)}`;
      }
      crystals.push(SW.el('path', Object.assign({ d, fill: 'none', opacity: 0.55 }, line(1.6), { stroke: T().teal }), frost));
    }
    // padlock: shackle + body, in its own group so the shackle can drop shut
    const L = lockSize, lx = w / 2, ly = h / 2;
    const lock = SW.el('g', { transform: `translate(${lx} ${ly})` }, g);
    const shackle = SW.el('path', Object.assign({ d: `M${-L * 0.28} 0 V${-L * 0.32} A${L * 0.28} ${L * 0.28} 0 0 1 ${L * 0.28} ${-L * 0.32} V0`, fill: 'none' }, line(L * 0.09)), lock);
    SW.el('rect', Object.assign({ x: -L * 0.42, y: -L * 0.05, width: L * 0.84, height: L * 0.62, rx: L * 0.08, fill: T().ochre }, line(4)), lock);
    SW.el('circle', { cx: 0, cy: L * 0.22, r: L * 0.07, fill: T().ink }, lock);
    return {
      g, lock,
      settle(tl, at, dur) {
        tl.from(frost, { opacity: 0, duration: dur || M().transition_s }, at);
        tl.from(crystals, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s, stagger: { amount: dur || M().transition_s, from: 'random' } }, at);
        const t = at + (dur || M().transition_s) * 0.6;
        tl.from(lock, { opacity: 0, scale: 0.6, transformOrigin: '50% 50%', duration: M().reveal_s, ease: 'back.out(1.8)' }, t);
        tl.from(shackle, { y: -L * 0.22, duration: M().reveal_s * 0.5, ease: 'power3.in' }, t + M().reveal_s * 0.7);
      },
    };
  };

  // ---- balance scale: a beam on a post; pans hang from its ends; labels (HTML) follow the pans
  C.balanceScale = function (parent, { ctx, svg, x, y, span = 600, labels }) {
    const g = SW.el('g', { class: 'sw-scale', transform: `translate(${x} ${y})` }, svg);
    SW.el('path', Object.assign({ d: `M0 0 V${span * 0.62} M${-span * 0.18} ${span * 0.62} H${span * 0.18}`, fill: 'none' }, line(6)), g);
    SW.el('circle', Object.assign({ cx: 0, cy: 0, r: 12, fill: T().paper }, line(4)), g);
    const beam = SW.el('g', {}, g);
    SW.el('line', Object.assign({ x1: -span / 2, y1: 0, x2: span / 2, y2: 0 }, line(7)), beam);
    const pan = (side) => {
      const p = SW.el('g', {}, g);
      const px = (side * span) / 2, drop = span * 0.28, pw = span * 0.17;
      SW.el('path', Object.assign({ d: `M${px} 0 L${px - pw} ${drop} M${px} 0 L${px + pw} ${drop}`, fill: 'none' }, line(2.4)), p);
      SW.el('path', Object.assign({ d: `M${px - pw * 1.15} ${drop} Q${px} ${drop + pw * 0.7} ${px + pw * 1.15} ${drop} Z`, fill: side < 0 ? T().teal : T().ochre }, line(3)), p);
      return { g: p, x: px, drop };
    };
    const left = pan(-1), right = pan(1);
    const tags = (labels || []).map((text, i) => {
      const p = i ? right : left;
      const e = SW.html('div', { class: 'sw-label', 'data-text': '', text }, parent);
      e.style.fontSize = ctx.minPx + 'px';
      e.style.textAlign = 'center';
      e.style.whiteSpace = 'pre';
      return { e, p };
    });
    const out = {
      g,
      layout() {   // centre each label under its pan (after fonts load)
        for (const { e, p } of tags) {
          e.style.left = x + p.x - e.offsetWidth / 2 + 'px';
          e.style.top = y + p.drop + span * 0.16 + 'px';
        }
      },
      // tilt the beam by deg (positive = right side down); pans and labels move with the beam ends
      tilt(tl, at, deg, dur) {
        const d = dur || M().transition_s;
        const dy = Math.sin((deg * Math.PI) / 180) * (span / 2);
        tl.to(beam, { rotation: deg, svgOrigin: '0 0', duration: d, ease: 'sine.inOut' }, at);
        tl.to(left.g, { y: -dy, duration: d, ease: 'sine.inOut' }, at);
        tl.to(right.g, { y: dy, duration: d, ease: 'sine.inOut' }, at);
        for (const t of tags) tl.to(t.e, { y: t.p === left ? -dy : dy, duration: d, ease: 'sine.inOut' }, at);
      },
    };
    out.level = (tl, at, dur) => out.tilt(tl, at, 0, dur);
    return out;
  };

  // ---- school cutaway: rooms in a row, pupils as small seeded figures; rebalance moves pupils
  C.schoolRooms = function (parent, { x, y, roomW = 260, roomH = 220, rooms, seed = 1 }) {
    const g = SW.el('g', { class: 'sw-school', transform: `translate(${x} ${y})` }, parent);
    const r = SW.rng(seed);
    const W = roomW * rooms.length;
    SW.el('path', Object.assign({ d: `M-30 0 L${W / 2} ${-roomH * 0.55} L${W + 30} 0 Z`, fill: T().paper_shade }, line(4)), g);
    rooms.forEach((_, i) => SW.el('rect', Object.assign({ x: i * roomW, y: 0, width: roomW, height: roomH, fill: T().paper }, line(4)), g));
    const total = rooms.reduce((a, b) => a + b, 0);
    const pupils = [];
    const spot = (room, k, n) => {
      const cols = Math.max(4, Math.ceil(Math.sqrt(n * 1.6)));
      const gx = (roomW - 30) / cols, gy = Math.min(26, (roomH - 40) / Math.ceil(n / cols));
      return [room * roomW + 15 + gx * (k % cols) + gx / 2, roomH - 14 - gy * Math.floor(k / cols)];
    };
    let idx = 0;
    rooms.forEach((n, room) => {
      for (let k = 0; k < n; k++, idx++) {
        const [px, py] = spot(room, k, n);
        const p = SW.el('g', { transform: `translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(1.5)` }, g);
        const coat = r.pick([T().slate, T().teal, T().ochre, T().ink]);
        SW.el('rect', { x: -4, y: -14, width: 8, height: 12, rx: 3, fill: coat }, p);
        SW.el('circle', { cx: 0, cy: -18, r: 4, fill: T().ink }, p);
        pupils.push({ el: p, room, x: px, y: py });
      }
    });
    return {
      g, pupils, size: [W, roomH],
      // move pupils so every room has about the same number
      rebalance(tl, at, dur) {
        const per = Math.ceil(total / rooms.length);
        const count = rooms.map(() => 0);
        const order = pupils.slice().sort((a, b) => rooms[b.room] - rooms[a.room]);
        const plan = new Map();
        for (const p of pupils) if (count[p.room] < per) { plan.set(p, p.room); count[p.room]++; }
        for (const p of order) if (!plan.has(p)) { const room = count.indexOf(Math.min(...count)); plan.set(p, room); count[room]++; }
        const seen = rooms.map(() => 0);
        pupils.forEach((p, i) => {
          const room = plan.get(p), [nx, ny] = spot(room, seen[room]++, per);
          if (room === p.room && Math.abs(nx - p.x) < 1 && Math.abs(ny - p.y) < 1) return;
          // GSAP reads the starting translate from the transform attribute, so these are end positions
          tl.to(p.el, { x: nx, y: ny, duration: dur || M().transition_s * 1.5, ease: 'power2.inOut' }, at + (i % 20) * 0.02);
        });
      },
    };
  };

  // ---- hemicycle: a chamber's seats as dots in arcs (n seats). light() colours a share of them;
  // grow() adds seats (a second, larger hemicycle fades in). Seat dots are a picture of a count, not a seating plan.
  C.hemicycle = function (parent, { cx, cy, r0 = 140, r1 = 420, n = 543, dot, colour }) {
    const g = SW.el('g', { class: 'sw-hemicycle' }, parent);
    const rows = Math.max(4, Math.round(Math.sqrt(n / 4.2)));
    const radii = [...Array(rows)].map((_, i) => r0 + ((r1 - r0) * i) / (rows - 1));
    const total = radii.reduce((a, b) => a + b, 0);
    const per = radii.map((r) => Math.max(3, Math.round((n * r) / total)));
    let diff = n - per.reduce((a, b) => a + b, 0);
    for (let i = rows - 1; diff !== 0; i = (i + rows - 1) % rows) { per[i] += Math.sign(diff); diff -= Math.sign(diff); }
    const d = dot || Math.max(3, ((r1 - r0) / rows) * 0.36);
    const pts = [];
    radii.forEach((r, i) => { for (let k = 0; k < per[i]; k++) { const a = Math.PI - (Math.PI * (k + 0.5)) / per[i]; pts.push({ a, x: cx + Math.cos(a) * r, y: cy - Math.sin(a) * r }); } });
    pts.sort((p, q) => q.a - p.a);   // left to right, so a lit share reads as one block
    const dots = pts.map((p) => SW.el('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: d, fill: colour || T().paper_shade, stroke: T().ink, 'stroke-width': 1.4 }, g));
    return {
      g, dots, n,
      appear(tl, at, dur) { tl.from(dots, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s * 0.7, stagger: { amount: dur || M().transition_s } }, at); },
      light(tl, at, fraction, col, dur) {
        const k = Math.round(dots.length * fraction);
        tl.to(dots.slice(0, k), { attr: { fill: col || T().teal }, duration: M().reveal_s * 0.6, stagger: { amount: dur || M().transition_s } }, at);
      },
    };
  };

  // ---- an invented state divided into constituencies: a shape full of people dots, then boundary
  // lines drawn so each part holds about the same number of people. Never a real place.
  C.dividedState = function (parent, { x, y, w, h, people = 120, parts = 4, seed = 1 }) {
    const g = SW.el('g', { class: 'sw-divided', transform: `translate(${x} ${y})` }, parent);
    const r = SW.rng(seed);
    const pts = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, k = r.range(0.86, 1.08); pts.push([w / 2 + Math.cos(a) * (w / 2) * k * 0.94, h / 2 + Math.sin(a) * (h / 2) * k * 0.94]); }
    const outline = SW.el('path', Object.assign({ d: SW.smooth(pts, true), fill: T().paper_shade }, line(5)), g);
    const clipId = `div-clip-${seed}`;
    const clip = SW.el('clipPath', { id: clipId }, SW.defs(parent.ownerSVGElement || parent));
    SW.el('path', { d: SW.smooth(pts, true) }, clip);
    const inner = SW.el('g', { 'clip-path': `url(#${clipId})` }, g);
    // people: rejection-sample inside an ellipse, so they spread over the shape
    const dots = [];
    while (dots.length < people) {
      const px = r.range(0.08, 0.92) * w, py = r.range(0.08, 0.92) * h;
      if (((px - w / 2) / (w * 0.42)) ** 2 + ((py - h / 2) / (h * 0.42)) ** 2 > 1) continue;
      dots.push(SW.el('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: 7, fill: r.pick([T().slate, T().teal, T().ink]) }, inner));
    }
    // boundaries: split the dots into `parts` equal groups by angle round the centre, then draw the cuts
    const ang = dots.map((d) => Math.atan2(+d.getAttribute('cy') - h / 2, +d.getAttribute('cx') - w / 2)).sort((a, b) => a - b);
    const cuts = [];
    for (let k = 0; k < parts; k++) {
      const i = Math.floor((k * ang.length) / parts);
      const a = k === 0 ? ang[0] - 0.02 : (ang[i - 1] + ang[i]) / 2;
      const ex = w / 2 + Math.cos(a) * w * 0.4, ey = h / 2 + Math.sin(a) * h * 0.4;   // inside the outline
      const mx = (w / 2 + ex) / 2 + r.range(-18, 18), my = (h / 2 + ey) / 2 + r.range(-18, 18);
      cuts.push(SW.el('path', Object.assign({ d: `M${w / 2} ${h / 2} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`, fill: 'none' }, line(7), { stroke: T().teal, 'stroke-linecap': 'round' }), g));
    }
    return {
      g, dots, cuts, outline,
      draw(tl, at) { tl.from(outline, { drawSVG: '0%', duration: M().transition_s, ease: 'power2.inOut' }, at); },
      fill(tl, at, dur) { tl.from(dots, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s * 0.6, stagger: { amount: dur || 1.5, from: 'random' } }, at); },
      divide(tl, at, dur) { cuts.forEach((c, i) => tl.from(c, { drawSVG: '0%', duration: (dur || 1.6) / parts * 1.4, ease: 'power1.inOut' }, at + (i * (dur || 1.6)) / parts)); },
    };
  };

  // ---- a real state, drawn large on its own (data/india.js outline), filled with people dots and
  // divided into `parts` areas of about equal numbers of people. The creator's rule: no invented
  // states; examples use a real state's shape. Numbers shown on it are the script's, never the map's.
  C.realState = function (parent, { name, x, y, w, h, people = 140, parts = 4, seed = 1, colour }) {
    const st = SW.data.india.states[name];
    if (!st) throw new Error(`no state "${name}" in data/india.js`);
    const g = SW.el('g', { class: 'sw-real-state' }, parent);
    const probe = SW.el('path', { d: st.d }, g);
    const bb = probe.getBBox();
    probe.remove();
    const k = Math.min(w / bb.width, h / bb.height);
    const ox = x + (w - bb.width * k) / 2 - bb.x * k, oy = y + (h - bb.height * k) / 2 - bb.y * k;
    const inner = SW.el('g', { transform: `translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(${k.toFixed(4)})` }, g);
    const outline = SW.el('path', { d: st.d, fill: colour || T().paper_shade, stroke: T().ink, 'stroke-width': 5 / k, 'stroke-linejoin': 'round' }, inner);
    const r = SW.rng(seed);
    const dots = [], pts = [];
    let tries = 0;
    while (dots.length < people && tries++ < people * 200) {
      const px = bb.x + r.range(0.03, 0.97) * bb.width, py = bb.y + r.range(0.03, 0.97) * bb.height;
      if (!outline.isPointInFill(new DOMPoint(px, py))) continue;
      pts.push([px, py]);
      dots.push(SW.el('circle', { cx: px.toFixed(2), cy: py.toFixed(2), r: 7 / k, fill: r.pick([T().slate, T().teal, T().ink]) }, inner));
    }
    // cuts: split the dots into equal groups by angle round their centre
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const ang = pts.map(([px, py]) => Math.atan2(py - cy, px - cx)).sort((a, b) => a - b);
    const clipId = `rs-clip-${seed}`;
    const clip = SW.el('clipPath', { id: clipId }, SW.defs(parent.ownerSVGElement || parent));
    SW.el('path', { d: st.d }, clip);
    const cutsG = SW.el('g', { 'clip-path': `url(#${clipId})` }, inner);
    const reach = Math.max(bb.width, bb.height);
    const cuts = [];
    for (let i = 0; i < parts; i++) {
      const j = Math.floor((i * ang.length) / parts);
      const a = i === 0 ? ang[0] - 0.02 : (ang[j - 1] + ang[j]) / 2;
      cuts.push(SW.el('path', { d: `M${cx.toFixed(1)} ${cy.toFixed(1)} L${(cx + Math.cos(a) * reach).toFixed(1)} ${(cy + Math.sin(a) * reach).toFixed(1)}`,
        fill: 'none', stroke: T().teal, 'stroke-width': 7 / k, 'stroke-linecap': 'round' }, cutsG));
    }
    return {
      g, dots, cuts, outline, centre: { x: ox + cx * k, y: oy + cy * k },
      draw(tl, at) { tl.from(outline, { drawSVG: '0%', duration: M().transition_s, ease: 'power2.inOut' }, at); },
      fill(tl, at, dur) { tl.from(dots, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s * 0.6, stagger: { amount: dur || 1.5, from: 'random' } }, at); },
      divide(tl, at, dur) { cuts.forEach((c, i) => tl.from(c, { drawSVG: '0%', duration: (dur || 1.6) / parts * 1.4, ease: 'power1.inOut' }, at + (i * (dur || 1.6)) / parts)); },
      // move the lines (the redraw), turning each cut about the centre
      redraw(tl, at, dur) { tl.to(cuts, { rotation: (i) => (i % 2 ? 10 : -8), svgOrigin: `${cx.toFixed(1)} ${cy.toFixed(1)}`, duration: dur || 2.4, ease: 'power2.inOut' }, at); },
    };
  };

  // ---- cake: a round cake seen from above, cut into slices (shares). grow() bakes a bigger cake:
  // every slice grows and keeps its share. The script's comparison, never data.
  C.cake = function (parent, { x, y, r = 200, shares = [0.3, 0.25, 0.2, 0.15, 0.1], seed = 1 }) {
    const g = SW.el('g', { class: 'sw-cake', transform: `translate(${x} ${y})` }, parent);
    const body = SW.el('g', {}, g);
    const rr = SW.rng(seed);
    const cols = [T().ochre, T().paper_shade, T().teal, T().paper, T().slate];
    SW.el('circle', Object.assign({ cx: 0, cy: r * 0.08, r: r * 1.02, fill: T().ink, opacity: 0.12 }), body);   // shadow
    let a0 = -Math.PI / 2;
    const slices = shares.map((sh, i) => {
      const a1 = a0 + sh * Math.PI * 2;
      const big = a1 - a0 > Math.PI ? 1 : 0;
      const d = `M0 0 L${(Math.cos(a0) * r).toFixed(1)} ${(Math.sin(a0) * r).toFixed(1)} A${r} ${r} 0 ${big} 1 ${(Math.cos(a1) * r).toFixed(1)} ${(Math.sin(a1) * r).toFixed(1)} Z`;
      const el = SW.el('path', Object.assign({ d, fill: cols[i % cols.length], opacity: 0.85 }, line(3)), body);
      a0 = a1;
      return el;
    });
    // icing: a wavy rim and a few sprinkles
    const pts = [];
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, k = i % 2 ? 0.93 : 0.97; pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); }
    SW.el('path', Object.assign({ d: SW.smooth(pts, true), fill: 'none', opacity: 0.55 }, line(2.2), { stroke: T().paper }), body);
    for (let i = 0; i < 14; i++) {
      const a = rr.range(0, Math.PI * 2), d = rr.range(0.2, 0.8) * r, l = r * 0.05, t = rr.range(0, Math.PI);
      SW.el('line', { x1: Math.cos(a) * d - Math.cos(t) * l, y1: Math.sin(a) * d - Math.sin(t) * l, x2: Math.cos(a) * d + Math.cos(t) * l, y2: Math.sin(a) * d + Math.sin(t) * l, stroke: T().ink, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.6 }, body);
    }
    return {
      g, slices,
      show(tl, at) { tl.from(body, { scale: 0.6, opacity: 0, transformOrigin: '50% 50%', svgOrigin: '0 0', duration: M().reveal_s, ease: 'back.out(1.6)' }, at); },
      // bake a bigger cake: the whole cake scales by `factor`; each slice keeps its share
      grow(tl, at, factor, dur) { tl.to(body, { scale: factor || 1.5, svgOrigin: '0 0', duration: dur || M().transition_s * 1.5, ease: 'power2.inOut' }, at); },
      // point at one slice (a teal outline pulse) to show its share stays the same
      mark(tl, at, i) { tl.fromTo(slices[i || 0], { strokeWidth: 3 }, { strokeWidth: 10, stroke: T().teal, duration: M().reveal_s, yoyo: true, repeat: 1 }, at); },
    };
  };

  // ---- two invented states (never real ones), each holding a population of dots that can grow
  C.abstractStates = function (parent, { x, y, w, h, seed = 1 }) {
    const g = SW.el('g', { class: 'sw-abstract-states', transform: `translate(${x} ${y})` }, parent);
    const r = SW.rng(seed);
    const blob = (cx, cy, rx, ry) => {
      const pts = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2, k = r.range(0.82, 1.12);
        pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
      }
      return SW.smooth(pts, true);
    };
    const side = (k) => {
      const cx = w * (k ? 0.74 : 0.26), cy = h * 0.5, rx = w * 0.2, ry = h * 0.4;
      const shape = SW.el('path', Object.assign({ d: blob(cx, cy, rx, ry), fill: T().paper_shade }, line(4)), g);
      const people = SW.el('g', {}, g);
      return { shape, people, cx, cy, rx, ry, dots: [] };
    };
    const states = [side(0), side(1)];
    const add = (s, n) => {
      const made = [];
      for (let i = 0; i < n; i++) {
        const a = r.range(0, Math.PI * 2), d = Math.sqrt(r()) * 0.72;
        made.push(SW.el('circle', { cx: s.cx + Math.cos(a) * s.rx * d, cy: s.cy + Math.sin(a) * s.ry * d, r: 7, fill: r.pick([T().slate, T().teal, T().ink]) }, s.people));
      }
      s.dots.push(...made);
      return made;
    };
    return {
      g, states,
      draw(tl, at) { tl.from(states.map((s) => s.shape), { drawSVG: '0%', duration: M().transition_s, ease: 'power2.inOut' }, at); },
      // add n people to state k (0 = left, 1 = right), appearing over dur
      grow(tl, k, at, n, dur) {
        const made = add(states[k], n);
        tl.from(made, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s, stagger: { amount: dur || M().transition_s } }, at);
      },
      settle(k, n) { add(states[k], n); },   // people already there at the start
    };
  };
})();
