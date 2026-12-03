// Infographic components (ARCHITECTURE.md §7a): counters, bars, timelines, documents, source cards,
// seat grids, vote boards, checklists, name cards and the end card. Each takes a ctx (from
// SW.context) so its text is never smaller than the format's minimum, and returns an object whose
// methods add tweens to a timeline at a given time. No method contains a fixed second: times come
// from the scene (cues) and durations from the motion tokens.
(function () {
  const SW = window.SW;
  const C = (SW.components = SW.components || {});
  const M = () => SW.tokens.motion;
  const T = () => SW.tokens.colours;
  const px = (v) => v + 'px';
  const place = (el, o) => { for (const k of ['left', 'top', 'right', 'bottom', 'width']) if (o[k] != null) el.style[k] = px(o[k]); };
  const txt = (parent, cls, str, size, extra) => {
    const e = SW.html('div', Object.assign({ class: cls, 'data-text': '', text: str }, extra || {}), parent);
    e.style.fontSize = px(size);
    return e;
  };
  const size = (ctx, s, k) => Math.max(ctx.minPx, s || Math.round(ctx.minPx * (k || 1)));
  const reveal = (tl, el, at, dy) => tl.from(el, { opacity: 0, y: dy == null ? 24 : dy, duration: M().reveal_s, ease: 'power2.out' }, at);

  // ---- counter: a number that runs from one value to another (tabular figures, so it doesn't jitter)
  // grouping: false for years (1976, not 1,976)
  C.counter = function (parent, { ctx, left, top, value = 0, size: s, prefix = '', suffix = '', decimals = 0, colour, grouping = true }) {
    const fmt = (v) => prefix + v.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: grouping }) + suffix;
    const el = txt(parent, 'sw-data sw-counter', fmt(value), size(ctx, s, 2.2));
    place(el, { left, top });
    if (colour) el.style.color = colour;
    const state = { v: value };
    return {
      el,
      run(tl, at, from, to, dur) {
        tl.fromTo(state, { v: from }, { v: to, duration: dur || M().transition_s * 1.4, ease: 'power2.out',
          onUpdate: () => { el.textContent = fmt(decimals ? state.v : Math.round(state.v)); } }, at);
      },
      show(tl, at) { reveal(tl, el, at); },
    };
  };

  // ---- source card: the index-card lower third shown whenever a figure or quotation is on screen
  C.sourceCard = function (parent, { ctx, text, left, right, top, bottom, width }) {
    if (!/^Source: /.test(text)) throw new Error(`a source card starts "Source: " (got "${text}")`);
    const el = SW.html('div', { class: 'sw-source' }, parent);
    place(el, { left, right, top, bottom, width });
    const t = txt(el, 'sw-source-text', text, ctx.minPx);
    if (width) { t.style.whiteSpace = 'normal'; }
    return {
      el,
      show(tl, at) { tl.from(el, { opacity: 0, x: right != null ? 30 : -30, duration: M().reveal_s, ease: 'power2.out' }, at); },
      hide(tl, at) { tl.to(el, { opacity: 0, duration: M().reveal_s * 0.6 }, at); },
    };
  };

  // ---- paired bars: e.g. seats today vs seats if they followed population
  C.shareBars = function (parent, { ctx, left, top, width, rows, max, rowGap, barH, colours, legend }) {
    const col = colours || [T().slate, T().ochre];
    const labelW = Math.round(width * 0.34);
    const bh = barH || Math.round(ctx.minPx * 0.62);
    const gap = rowGap || Math.round(bh * 2 + ctx.minPx * 1.5);
    const box = SW.html('div', { class: 'sw-bars' }, parent);
    place(box, { left, top, width });
    const out = { el: box, rows: [] };
    if (legend) {
      const stack = width < 1200;   // narrow frames: one legend entry per line
      legend.forEach((name, k) => {
        const l = txt(box, 'sw-label', '■ ' + name, ctx.minPx);
        Object.assign(l.style, stack
          ? { left: px(labelW), top: px(-ctx.minPx * 1.4 * (legend.length - k) - 10), color: col[k] }
          : { left: px(labelW + k * Math.round((width - labelW) / 2)), top: px(-ctx.minPx * 1.6), color: col[k] });
      });
    }
    rows.forEach((r, i) => {
      const y = i * gap;
      const label = txt(box, 'sw-label', r.label, ctx.minPx);
      Object.assign(label.style, { left: '0px', top: px(y + bh - ctx.minPx * 0.55) });
      const bars = [r.a, r.b].map((v, k) => {
        const row = SW.html('div', { class: 'sw-bars-row' }, box);
        Object.assign(row.style, { left: px(labelW), top: px(y + k * (bh + 6)), width: px(width - labelW), height: px(bh) });
        const bar = SW.html('div', { class: 'sw-bar' }, row);
        Object.assign(bar.style, { width: px(((width - labelW) * v) / max), background: col[k] });
        return bar;
      });
      out.rows.push({ label, bars, values: [r.a, r.b] });
    });
    out.grow = (tl, at, stagger) => {
      out.rows.forEach((r, i) => {
        tl.from(r.label, { opacity: 0, duration: M().reveal_s }, at + i * (stagger || 0.15));
        tl.from(r.bars, { scaleX: 0, duration: M().transition_s, ease: 'power2.out', stagger: 0.12 }, at + i * (stagger || 0.15));
      });
    };
    // move one bar to a new value (keeps the same scale)
    out.set = (tl, at, i, k, v) => {
      tl.to(out.rows[i].bars[k], { scaleX: v / out.rows[i].values[k], duration: M().transition_s, ease: 'power2.inOut' }, at);
    };
    return out;
  };

  // ---- timeline: a dated line with folio cards
  C.timeline = function (parent, { ctx, left, top, width, items }) {
    const box = SW.html('div', { class: 'sw-timeline' }, parent);
    place(box, { left, top, width });
    const line = SW.html('div', { class: 'rule' }, box);
    Object.assign(line.style, { left: '0px', top: '0px', width: px(width), height: '5px', transformOrigin: '0 50%' });
    const cards = items.map((it, i) => {
      const x = items.length === 1 ? width / 2 : (width * (i + 0.5)) / items.length;
      const tick = SW.html('div', { class: 'rule' }, box);
      Object.assign(tick.style, { left: px(x - 2.5), top: '-14px', width: '5px', height: '33px' });
      const item = SW.html('div', { class: 'sw-tl-item' }, box);
      Object.assign(item.style, { left: px(x), top: px(42) });
      const card = SW.html('div', { class: 'sw-tl-card' }, item);
      const a = txt(card, 'sw-data', it.label, size(ctx, null, 1.3));
      a.style.position = 'relative';
      const parts = [card, tick];
      if (it.sub) {
        const b = txt(card, 'sw-label', it.sub, ctx.minPx);
        Object.assign(b.style, { position: 'relative', marginTop: '8px', color: T().slate });
      }
      return { item, tick, parts };
    });
    return {
      el: box, cards,
      draw(tl, at, dur) { tl.from(line, { scaleX: 0, duration: dur || M().transition_s, ease: 'power2.inOut' }, at); },
      reveal(tl, i, at) { tl.from(cards[i].parts, { opacity: 0, y: 20, duration: M().reveal_s, ease: 'power2.out' }, at); },
    };
  };

  // ---- document card: a law or Bill, with an optional clause underlined in red ink
  C.documentCard = function (parent, { ctx, left, top, width, kicker, title, lines = 3, clause }) {
    const el = SW.html('div', { class: 'sw-doc' }, parent);
    place(el, { left, top, width });
    if (kicker) txt(el, 'sw-kicker', kicker, ctx.minPx).style.position = 'relative';
    const t = txt(el, 'sw-doc-title', title, size(ctx, null, 1.25));
    t.style.position = 'relative';
    for (let i = 0; i < lines; i++) {
      const l = SW.html('div', { class: 'sw-doc-line' }, el);
      l.style.width = (92 - ((i * 37) % 30)) + '%';
    }
    let line = null;
    if (clause) {
      const c = txt(el, 'sw-doc-clause', clause, ctx.minPx);
      c.style.position = 'relative';
      line = SW.html('div', { class: 'sw-underline' }, c);
    }
    return {
      el,
      open(tl, at) { tl.from(el, { opacity: 0, y: 40, rotation: -2, duration: M().reveal_s, ease: 'power2.out' }, at); },
      underline(tl, at) {
        if (!line) throw new Error('documentCard: no clause to underline');
        tl.from(line, { scaleX: 0, duration: M().reveal_s * 1.2, ease: 'power2.inOut' }, at);
      },
      strike(tl, at) {
        const x = SW.html('div', { class: 'sw-underline' }, el);
        Object.assign(x.style, { top: '50%', bottom: 'auto', left: '-4%', right: '-4%', height: '10px', transform: 'rotate(-8deg)' });
        tl.from(x, { scaleX: 0, duration: M().reveal_s, ease: 'power2.inOut' }, at);
      },
    };
  };

  // ---- seat grid: dots for seats; a share lights up (row by row, so it reads as a fraction)
  C.seatGrid = function (parent, { x = 0, y = 0, cols, rows, r = 9, gap = 26, id = 'grid' }) {
    const g = SW.el('g', { class: 'sw-grid', transform: `translate(${x} ${y})` }, parent);
    const dots = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        dots.push(SW.el('circle', { cx: i * gap, cy: j * gap, r, fill: T().paper_shade, stroke: T().ink, 'stroke-width': 1.6 }, g));
      }
    }
    return {
      g, dots, size: [cols * gap, rows * gap],
      appear(tl, at, dur) { tl.from(dots, { scale: 0, transformOrigin: '50% 50%', duration: M().reveal_s, stagger: { amount: dur || M().reveal_s } }, at); },
      light(tl, at, fraction, colour) {
        const n = Math.round(dots.length * fraction);
        tl.to(dots.slice(0, n), { attr: { fill: colour || T().ochre }, duration: M().reveal_s, stagger: { amount: M().transition_s } }, at);
      },
    };
  };

  // ---- vote board: ayes against noes, with the two-thirds-of-those-voting line
  C.voteBoard = function (parent, { ctx, left, top, width, house, ayes, noes, date }) {
    const box = SW.html('div', { class: 'sw-vote' }, parent);
    place(box, { left, top, width });
    const head = txt(box, 'sw-label', house + (date ? '  ·  ' + date : ''), ctx.minPx);
    head.style.left = '0px';
    const barTop = Math.round(ctx.minPx * 1.6), barH = Math.round(ctx.minPx * 1.2);
    const track = SW.html('div', { class: 'sw-bars-row' }, box);
    Object.assign(track.style, { left: '0px', top: px(barTop), width: px(width), height: px(barH), border: `3px solid ${T().ink}`, boxSizing: 'border-box', background: T().paper });
    const total = ayes + noes;
    const yes = SW.html('div', { class: 'sw-bar' }, track);
    Object.assign(yes.style, { width: px((width - 6) * ayes / total), background: T().teal, border: 'none' });
    const need = SW.html('div', { class: 'sw-need' }, box);
    const nx = width * 2 / 3;
    Object.assign(need.style, { position: 'absolute', left: px(nx - 3), top: px(barTop - 14), width: '6px', height: px(barH + 28), background: T().ink });
    const needL = txt(box, 'sw-data', '⅔', ctx.minPx);
    Object.assign(needL.style, { left: px(nx - ctx.minPx * 0.3), top: px(barTop + barH + 18) });
    const a = C.counter(box, { ctx, left: 0, top: barTop + barH + 18, value: ayes, size: ctx.minPx * 1.3 });
    const n = C.counter(box, { ctx, left: null, top: barTop + barH + 18, value: noes, size: ctx.minPx * 1.3 });
    n.el.style.right = '0px';
    const passes = ayes / total >= 2 / 3;
    const verdict = txt(box, 'sw-label', passes ? '✓ Passed' : '✗ Short of two-thirds', ctx.minPx);
    Object.assign(verdict.style, { left: '0px', top: px(barTop + barH + 30 + ctx.minPx * 1.5), color: passes ? T().teal : T().signal_red });
    return {
      el: box, passes,
      fill(tl, at, dur) {
        const d = dur || M().transition_s * 1.6;
        tl.from(yes, { scaleX: 0, duration: d, ease: 'power2.out' }, at);
        a.run(tl, at, 0, ayes, d);
        n.run(tl, at, 0, noes, d);
      },
      show(tl, at) { reveal(tl, [head, track, need, needL, a.el, n.el], at, 16); },
      decide(tl, at) { tl.from(verdict, { opacity: 0, scale: 1.3, transformOrigin: '0 50%', duration: M().reveal_s, ease: 'back.out(2)' }, at); },
    };
  };

  // ---- checklist: steps done (ticks) and still to come (empty boxes)
  C.checklist = function (parent, { ctx, left, top, items, rowGap }) {
    const box = SW.html('div', { class: 'sw-checklist' }, parent);
    place(box, { left, top });
    const s = size(ctx, null, 1.1), b = Math.round(s * 1.1), gap = rowGap || Math.round(s * 1.9);
    const rows = items.map((it, i) => {
      const row = SW.html('div', { class: 'sw-check-row' }, box);
      Object.assign(row.style, { left: '0px', top: px(i * gap) });
      const cb = SW.html('div', { class: 'sw-check-box' }, row);
      Object.assign(cb.style, { width: px(b), height: px(b), marginRight: px(Math.round(s * 0.5)) });
      const mark = txt(cb, 'sw-label', '✓', Math.round(b * 1.05));
      Object.assign(mark.style, { left: px(b * 0.08), top: px(-b * 0.12), color: T().teal, opacity: 0 });
      const label = txt(row, 'sw-label', it.text, s);
      label.style.position = 'relative';
      return { row, mark, done: !!it.done };
    });
    return {
      el: box, rows,
      reveal(tl, i, at) {
        tl.from(rows[i].row, { opacity: 0, x: -24, duration: M().reveal_s, ease: 'power2.out' }, at);
        if (rows[i].done) tl.to(rows[i].mark, { opacity: 1, duration: M().reveal_s * 0.5 }, at + M().reveal_s * 0.6);
      },
      tick(tl, i, at) { tl.to(rows[i].mark, { opacity: 1, duration: M().reveal_s * 0.5 }, at); },
      // the open boxes pulse once (never loop)
      pulseOpen(tl, at) {
        const open = rows.filter((r) => !r.done).map((r) => r.row.querySelector('.sw-check-box'));
        tl.to(open, { scale: 1.12, duration: M().reveal_s * 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, at);
      },
    };
  };

  // ---- name card: a real person shown without a likeness (decision D6)
  C.nameCard = function (parent, { ctx, left, top, name, role }) {
    const el = SW.html('div', { class: 'sw-name' }, parent);
    place(el, { left, top });
    txt(el, 'sw-name-name', name, size(ctx, null, 1.3)).style.position = 'relative';
    if (role) txt(el, 'sw-name-role', role, ctx.minPx).style.position = 'relative';
    return { el, show(tl, at) { tl.from(el, { opacity: 0, x: -30, duration: M().reveal_s, ease: 'power2.out' }, at); } };
  };

  // ---- end card: channel name and a call to action
  C.endCard = function (parent, { ctx, line }) {
    const el = SW.html('div', { class: 'sw-end' }, parent);
    Object.assign(el.style, { position: 'absolute', left: '0px', top: '0px', width: px(ctx.w), height: px(ctx.h) });
    const name = txt(el, 'txt title', 'Social Worker', size(ctx, null, ctx.portrait ? 2.2 : 2.6));
    const sub = txt(el, 'sw-label', line, size(ctx, null, 1.1));
    const rule = SW.html('div', { class: 'rule' }, el);
    return {
      el,
      layout() {   // centred, after fonts load (measured in the real typeface)
        const nw = name.offsetWidth, sw = sub.offsetWidth, cy = ctx.h * (ctx.portrait ? 0.42 : 0.44);
        Object.assign(name.style, { left: px((ctx.w - nw) / 2), top: px(cy - name.offsetHeight) });
        Object.assign(rule.style, { left: px((ctx.w - 180) / 2), top: px(cy + 24) });
        Object.assign(sub.style, { left: px((ctx.w - sw) / 2), top: px(cy + 60) });
      },
      show(tl, at) {
        tl.from(name, { opacity: 0, y: 30, duration: M().reveal_s, ease: 'power2.out' }, at);
        tl.from(rule, { scaleX: 0, duration: M().reveal_s, ease: 'power2.inOut' }, at + 0.15);
        tl.from(sub, { opacity: 0, duration: M().reveal_s }, at + 0.3);
      },
    };
  };
})();
