// Gallery demos: one short, self-contained use of each component, laid out for landscape and for
// portrait. They feed the gallery page (for the creator to browse) and the visual regression test
// (scripts/gallery.mjs), which renders each at fixed times and compares against approved frames.
// Demo text is generic or marked illustrative; real figures only appear in episode scenes, with sources.
(function () {
  const SW = window.SW;
  const C = SW.components;
  const D = (SW.DEMOS = {});
  const svgLayer = (root, ctx) => {
    const l = SW.html('div', { class: 'layer' }, root);
    return SW.svg(ctx.w, ctx.h, l);
  };
  // a small caption that wraps inside the safe area; top: a y, or 'bottom' to sit on the safe area's floor
  const tag = (root, ctx, text, left, top) => {
    const s = safe(ctx);
    const e = SW.html('div', { class: 'tag', 'data-text': '', text }, root);
    Object.assign(e.style, { position: 'absolute', left: left + 'px', fontSize: ctx.minPx + 'px', whiteSpace: 'normal',
      maxWidth: (s.r - left) + 'px', background: 'var(--paper)', boxShadow: '0 0 0 10px var(--paper)' });
    e.style.top = (top === 'bottom' ? s.b - e.offsetHeight : top) + 'px';
    return e;
  };
  // the safe text area of each format (config/platforms.json)
  const safe = (ctx) => (ctx.portrait ? { l: 120, t: 288, r: 888, b: 1248 } : { l: 96, t: 54, r: 1824, b: 1026 });

  D.india_map = { dur: 3, build(tl, ctx, root) {
    const s = safe(ctx), svg = svgLayer(root, ctx);
    const sc = ctx.portrait ? 0.7 : 0.9;   // portrait: leave room under the map for the caption
    const map = C.indiaMap(svg, { x: ctx.portrait ? 190 : 860, y: ctx.portrait ? 170 : 40, scale: sc, id: 'demo-india' });
    map.fill(tl, 'Tamil Nadu', 0.6);
    const c = map.centroid('Tamil Nadu');
    const ink = SW.inkCircle(svg, c.x, c.y, 70, 80, SW.seed('demo-tn'));
    SW.drawOn(tl, ink, 1.4, 0.7);
    const t = tag(root, ctx, map.convention, s.l, 'bottom');
    tl.from(t, { opacity: 0, duration: 0.5 }, 0.3);
  } };

  D.place_map = { dur: 3, build(tl, ctx, root) {
    const s = safe(ctx), svg = svgLayer(root, ctx);
    const map = C.placeMap(svg, ctx.portrait ? { name: 'Malaysia', x: s.l, y: s.t, w: s.r - s.l, h: (s.b - s.t) * 0.8, id: 'demo-place' }
                                              : { name: 'North Carolina', x: 760, y: 120, w: 1060, h: 840, id: 'demo-place' });
    map.draw(tl, 0.2);
    map.fill(tl, 1.4);
    const t = tag(root, ctx, map.convention, s.l, 'bottom');
    tl.from(t, { opacity: 0, duration: 0.5 }, 0.3);
  } };

  D.constituency_mesh = { dur: 3, build(tl, ctx, root) {
    const s = safe(ctx), svg = svgLayer(root, ctx);
    // zoom on Uttar Pradesh: place the map so the state fills the frame
    const sc = ctx.portrait ? 2.6 : 2.4;
    const probe = SW.data.india.states['Uttar Pradesh'].c;
    const map = C.indiaMap(svg, { x: ctx.w / 2 - probe[0] * sc, y: ctx.h * (ctx.portrait ? 0.4 : 0.5) - probe[1] * sc, scale: sc, id: 'demo-mesh-map' });
    map.fill(tl, 'Uttar Pradesh', 0, SW.tokens.colours.paper_shade, 0);
    const mesh = C.constituencyMesh(map, { state: 'Uttar Pradesh', seed: SW.seed('demo-up'), cell: 16, id: 'demo-mesh' });
    mesh.draw(tl, 0.3);
    mesh.redraw(tl, 1.6);
    tag(root, ctx, 'Illustrative boundaries', s.l, ctx.portrait ? s.t : 'bottom');
  } };

  D.counter = { dur: 2.5, build(tl, ctx, root) {
    const s = safe(ctx);
    const a = C.counter(root, { ctx, left: s.l, top: ctx.portrait ? 520 : 380, value: 850, size: ctx.minPx * 3.2 });
    a.run(tl, 0.2, 550, 850, 1.6);
    const l = SW.html('div', { class: 'sw-label', 'data-text': '', text: 'An example counter' }, root);
    Object.assign(l.style, { left: s.l + 'px', top: (ctx.portrait ? 420 : 280) + 'px', fontSize: ctx.minPx + 'px' });
  } };

  D.source_card = { dur: 2, build(tl, ctx, root) {
    const s = safe(ctx);
    const card = C.sourceCard(root, ctx.portrait
      ? { ctx, text: 'Source: An example publisher; another publisher', left: s.l, top: 1000, width: s.r - s.l }
      : { ctx, text: 'Source: An example publisher; another publisher', left: s.l, bottom: 1080 - s.b });
    card.show(tl, 0.3);
  } };

  D.share_bars = { dur: 3, build(tl, ctx, root) {
    const s = safe(ctx);
    const bars = C.shareBars(root, { ctx, left: s.l, top: ctx.portrait ? 460 : 260, width: s.r - s.l, max: 140,
      legend: ['Seats now', 'By population'],
      rows: [{ label: 'State A', a: 59, b: 43 }, { label: 'State B', a: 120, b: 137 }, { label: 'State C', a: 30, b: 21 }] });
    bars.grow(tl, 0.2);
    tag(root, ctx, 'Example values', s.l, 'bottom');
  } };

  D.timeline = { dur: 3, build(tl, ctx, root) {
    const s = safe(ctx);
    const items = ctx.portrait
      ? [{ label: '1952', sub: 'First' }, { label: '1963', sub: 'Second' }]
      : [{ label: '1952', sub: 'First' }, { label: '1963', sub: 'Second' }, { label: '1973', sub: 'Third' }];
    const t = C.timeline(root, { ctx, left: s.l, top: ctx.portrait ? 640 : 460, width: s.r - s.l, items });
    t.draw(tl, 0.1);
    items.forEach((_, i) => t.reveal(tl, i, 0.6 + i * 0.5));
  } };

  D.document_card = { dur: 3, build(tl, ctx, root) {
    const s = safe(ctx);
    const d = C.documentCard(root, { ctx, left: s.l + (ctx.portrait ? 0 : 420), top: ctx.portrait ? 360 : 140, width: ctx.portrait ? s.r - s.l - 80 : 900,
      kicker: 'Example document', title: 'An Act about seats', lines: 3, clause: 'seats shared in proportion to population' });
    d.open(tl, 0.2);
    d.underline(tl, 1.4);
  } };

  D.seat_grid = { dur: 3, build(tl, ctx, root) {
    const svg = svgLayer(root, ctx);
    const cols = ctx.portrait ? 18 : 30, rows = ctx.portrait ? 20 : 15, gap = ctx.portrait ? 40 : 44;
    const g = C.seatGrid(svg, { x: (ctx.w - (cols - 1) * gap) / 2, y: ctx.portrait ? 340 : 150, cols, rows, r: gap * 0.34, gap });
    g.appear(tl, 0.1, 0.6);
    g.light(tl, 1.2, 1 / 3);
  } };

  D.vote_board = { dur: 3.5, build(tl, ctx, root) {
    const s = safe(ctx), w = s.r - s.l;
    const b1 = C.voteBoard(root, { ctx, left: s.l, top: ctx.portrait ? 360 : 160, width: ctx.portrait ? w : w * 0.46, house: 'House A', ayes: 300, noes: 100 });
    const b2 = C.voteBoard(root, { ctx, left: ctx.portrait ? s.l : s.l + w * 0.54, top: ctx.portrait ? 820 : 160, width: ctx.portrait ? w : w * 0.46, house: 'House B', ayes: 210, noes: 190 });
    for (const [b, t] of [[b1, 0.2], [b2, 0.5]]) { b.show(tl, t); b.fill(tl, t + 0.4); b.decide(tl, t + 2.0); }
  } };

  D.checklist = { dur: 3, build(tl, ctx, root) {
    const s = safe(ctx);
    const c = C.checklist(root, { ctx, left: s.l, top: ctx.portrait ? 420 : 240,
      items: [{ text: 'Step one', done: true }, { text: 'Step two', done: true }, { text: 'Step three' }, { text: 'Step four' }] });
    c.rows.forEach((_, i) => c.reveal(tl, i, 0.2 + i * 0.35));
    c.pulseOpen(tl, 2.0);
  } };

  D.name_card = { dur: 2, build(tl, ctx, root) {
    const s = safe(ctx);
    C.nameCard(root, { ctx, left: s.l, top: ctx.portrait ? 900 : 700, name: 'A. Person', role: 'Role or title' }).show(tl, 0.3);
  } };

  D.end_card = { dur: 2, build(tl, ctx, root) {
    const e = C.endCard(root, { ctx, line: 'Full story on YouTube' });
    e.layout();
    e.show(tl, 0.2);
  } };

  D.freeze_lock = { dur: 3, build(tl, ctx, root) {
    const svg = svgLayer(root, ctx);
    const sc = ctx.portrait ? 0.86 : 0.9;
    C.indiaMap(svg, { x: ctx.portrait ? 110 : 860, y: ctx.portrait ? 300 : 40, scale: sc, id: 'demo-freeze-map' });
    const f = C.freezeLock(svg, { x: ctx.portrait ? 110 : 860, y: ctx.portrait ? 300 : 40, w: 1000 * sc, h: 1078 * sc, seed: SW.seed('demo-frost'), lockSize: 150 });
    f.settle(tl, 0.4, 1.2);
  } };

  D.balance_scale = { dur: 3.5, build(tl, ctx, root) {
    const svg = svgLayer(root, ctx);
    const span = ctx.portrait ? 440 : 760;
    const s = C.balanceScale(root, { ctx, svg, x: ctx.w / 2, y: ctx.portrait ? 560 : 300, span, labels: ['Principle\none', 'Principle\ntwo'] });
    s.layout();
    s.tilt(tl, 0.3, -12);
    s.tilt(tl, 1.3, 12);
    s.level(tl, 2.3);
  } };

  D.school_rooms = { dur: 3.5, build(tl, ctx, root) {
    const svg = svgLayer(root, ctx), s = safe(ctx);
    const roomW = ctx.portrait ? 200 : 300, n = 4;
    const sch = C.schoolRooms(svg, { x: (ctx.w - roomW * n) / 2, y: ctx.portrait ? 900 : 520, roomW, roomH: ctx.portrait ? 260 : 240, rooms: [8, 30, 12, 10], seed: SW.seed('demo-school') });
    sch.rebalance(tl, 0.8, 1.6);
    tag(root, ctx, 'An invented example', s.l, ctx.portrait ? s.t : s.t);
  } };

  D.abstract_states = { dur: 3.5, build(tl, ctx, root) {
    const svg = svgLayer(root, ctx), s = safe(ctx);
    const a = C.abstractStates(svg, { x: ctx.portrait ? 40 : 160, y: ctx.portrait ? 520 : 200, w: ctx.portrait ? 1000 : 1600, h: ctx.portrait ? 640 : 760, seed: SW.seed('demo-states') });
    a.settle(0, 12);
    a.settle(1, 12);
    a.draw(tl, 0.1);
    a.grow(tl, 1, 1.2, 40, 1.6);
    tag(root, ctx, 'Two invented states', s.l, s.t);
  } };
})();
