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
