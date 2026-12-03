// WP1b spike scene: one 10 s scene, laid out separately for landscape and portrait (portrait is
// never a crop). Two shots joined by a push-through transition:
//   A. an illustrative coastline map; a pin drops on a city and gets one red-ink circle
//   B. a civic building; a figure walks in and raises a hand; a red-ink circle marks the hand
// No seconds appear here: every time is a cue from timing.json, or a duration from the tokens.
// All content is openly illustrative (no real place, person or event), and the scene says so.
window.SW_SCENE = function build(tl, cues, ctx, root) {
  const SW = window.SW, T = SW.tokens.colours, M = SW.tokens.motion;
  const { w, h, portrait: P, minPx } = ctx;
  const C = SW.components;
  const end = ctx.dur;

  // ---------------- layout per format ----------------
  const L = P ? {
    // portrait: all text inside the area Reels and Shorts leave clear (config/platforms.json)
    map: { coastAt: 0.74, pinAt: 0.5 }, bleed: 0.08,
    title: { x: 120, y: 300, size: 132, width: 768 }, folio: { size: 56 },
    mapTag: { x: 120, y: 1110, text: 'Illustrative map\nNot a real place' },
    horizon: 1400, bScale: 0.8, bX: 140,
    hero: { x: 700, y: 1660, scale: 2.4, fromDx: 520 },
    crowd: { x0: 200, x1: 900, scale: 0.6 },
    caption: { x: 120, y: 300, size: 120, width: 768 },
    card: { left: 120, top: 460, text: 'Not a real place,\nperson or event' },
    pan: -40,
  } : {
    map: { coastAt: 0.62, pinAt: 0.56 }, bleed: 0.08,
    title: { x: 120, y: 120, size: 132, width: 900 }, folio: { size: 44 },
    mapTag: { x: 120, y: 940, text: 'Illustrative map · not a real place' },
    horizon: 860, bScale: 0.94, bX: 490,
    hero: { x: 1420, y: 1010, scale: 1.9, fromDx: 640 },
    crowd: { x0: 640, x1: 1310, scale: 0.62 },
    caption: { x: 120, y: 902, size: 104, width: 900 },
    card: { right: 96, top: 110, text: 'Not a real place, person or event' },
    pan: -70,
  };

  const layer = (cls, parent) => SW.html('div', { class: 'layer ' + cls }, parent || root);
  const text = (parent, cls, str, x, y, size) => {
    const e = SW.html('div', { class: 'txt ' + cls, 'data-text': '', text: str }, parent);
    Object.assign(e.style, { left: x + 'px', top: y + 'px', fontSize: size + 'px' });
    return e;
  };

  // ================= SHOT A: the map =================
  const shotA = layer('shot shot-a');
  const camA = layer('cam', shotA);
  const mw = Math.round(w * (1 + 2 * L.bleed)), mh = Math.round(h * (1 + 2 * L.bleed));
  const mapHolder = layer('map-holder', camA);
  Object.assign(mapHolder.style, { left: -(mw - w) / 2 + 'px', top: -(mh - h) / 2 + 'px', width: mw + 'px', height: mh + 'px' });
  const map = C.genericMap(mapHolder, { w: mw, h: mh, seed: SW.seed('spike-coast'), coastAt: L.map.coastAt, pinAt: L.map.pinAt });
  const pinX = map.pin.x - (mw - w) / 2, pinY = map.pin.headY - (mh - h) / 2;   // pin in frame space
  // red-ink circle around the pin (the shot's one red focus)
  const inkA = SW.svg(w, h, shotA, { class: 'ink' });
  const circleA = SW.inkCircle(inkA, pinX, pinY + 18, 92, 84, SW.seed('circle-a'));

  const titleBox = layer('title-box', shotA);
  const folio = text(titleBox, 'folio', 'Field notes · 01', L.title.x, L.title.y, L.folio.size);
  SW.fitText(folio, L.title.width, minPx);
  const title = text(titleBox, 'title', 'Who decides?', L.title.x, L.title.y + L.folio.size * 1.95, L.title.size);
  SW.fitText(title, L.title.width, minPx);
  const rule = SW.html('div', { class: 'rule' }, titleBox);
  Object.assign(rule.style, { left: L.title.x + 'px', top: L.title.y + L.folio.size * 1.5 + 'px' });
  const mapTag = text(shotA, 'tag', L.mapTag.text, L.mapTag.x, L.mapTag.y, minPx);
  SW.fitText(mapTag, w - 2 * L.mapTag.x, minPx);

  // ================= SHOT B: the hall =================
  const shotB = layer('shot shot-b');
  const arriveB = layer('cam', shotB);           // the arrival move (scale down into place)
  const camB = layer('cam', arriveB);            // the slow push-in
  const mk = (depth) => { const l = layer('depth', camB); const s = SW.svg(w, h, l); return { el: l, svg: s, depth }; };
  const sky = mk(0.15), far = mk(0.3), bldL = mk(0.55), crowdL = mk(0.75), heroL = mk(1.0);
  SW.grainFilter(sky.svg, 'sky-grain', SW.seed('sky'), 0.08);

  // sky and ground
  SW.el('rect', { x: -200, y: -200, width: w + 400, height: h + 400, fill: T.paper }, sky.svg);
  SW.el('rect', { x: -200, y: L.horizon, width: w + 400, height: h, fill: T.paper_shade }, sky.svg);
  SW.el('line', { x1: -200, y1: L.horizon, x2: w + 200, y2: L.horizon, stroke: T.ink, 'stroke-width': 2.5 }, sky.svg);
  for (let i = 1; i < 6; i++) {
    const y = L.horizon + i * i * (P ? 22 : 9);
    SW.el('line', { x1: -200, y1: y, x2: w + 200, y2: y, stroke: T.slate, 'stroke-width': 1.2, opacity: 0.35 }, sky.svg);
  }
  SW.el('rect', { x: -200, y: -200, width: w + 400, height: h + 400, filter: 'url(#sky-grain)' }, sky.svg);
  // far skyline: seeded blocks, hatched, low contrast
  SW.hatch(far.svg, 'far-hatch', T.slate, 8, 45, 1.3);
  const rr = SW.rng(SW.seed('skyline'));
  for (let x = -160; x < w + 160;) {
    const bw = rr.range(60, 150), bh = rr.range(60, P ? 330 : 230);
    SW.el('rect', { x, y: L.horizon - bh, width: bw, height: bh, fill: T.paper_shade, stroke: T.slate, 'stroke-width': 1.6, opacity: 0.9 }, far.svg);
    SW.el('rect', { x, y: L.horizon - bh, width: bw, height: bh, fill: 'url(#far-hatch)', opacity: 0.35 }, far.svg);
    x += bw + rr.range(-10, 24);
  }
  // the building, standing on the horizon
  const bg = SW.el('g', { transform: `translate(${L.bX} ${L.horizon - 820 * L.bScale}) scale(${L.bScale})` }, bldL.svg);
  const bld = C.civicBuilding(bg, { columns: 6, dome: true, id: 'spike-bldg' });
  // crowd on the lower steps (seeded), clear of the hero's spot
  C.crowd(crowdL.svg, { seed: SW.seed('crowd'), count: P ? 6 : 6, x0: L.crowd.x0, x1: L.crowd.x1, y: L.horizon - 4, scale: L.crowd.scale });
  // the hero, in the foreground, plus their shadow
  SW.el('ellipse', { cx: L.hero.x, cy: L.hero.y + 4, rx: 46 * L.hero.scale, ry: 9 * L.hero.scale, fill: T.ink, opacity: 0.18, class: 'hero-shadow' }, heroL.svg);
  const hero = C.figure(heroL.svg, { x: L.hero.x, y: L.hero.y, scale: L.hero.scale, coat: T.teal, seed: SW.seed('hero') });
  // red-ink circle around the raised hand (shot B's one red focus), placed from the rig's geometry
  const hand = C.figure.handAt(hero, 'R', C.figure.RAISED);
  const circleB = SW.inkCircle(heroL.svg, hand.x, hand.y, 30 * L.hero.scale, 28 * L.hero.scale, SW.seed('circle-b'));

  const captionBox = layer('caption-box', shotB);
  const caption = text(captionBox, 'caption', 'One raised hand.', L.caption.x, L.caption.y, L.caption.size);
  SW.fitText(caption, L.caption.width, minPx);
  const card = SW.html('div', { class: 'card' }, shotB);
  for (const k of ['left', 'right', 'top']) if (k in L.card) card.style[k] = L.card[k] + 'px';
  const cardK = SW.html('div', { class: 'card-kicker', 'data-text': '', text: 'Illustrative scene' }, card);
  const cardT = SW.html('div', { class: 'card-text', 'data-text': '', text: L.card.text }, card);
  for (const e of [cardK, cardT]) e.style.fontSize = minPx + 'px';

  // ================= timeline =================
  // Shot A
  tl.set(shotB, { opacity: 0 }, 0);
  SW.pushIn(tl, camA, { start: 0, dur: cues.zoom, ox: pinX, oy: pinY });
  tl.from(folio, { opacity: 0, y: 24, duration: M.reveal_s, ease: 'power2.out' }, cues.title);
  tl.from(rule, { scaleX: 0, transformOrigin: '0 50%', duration: M.reveal_s, ease: 'power2.inOut' }, cues.title + 0.1);
  tl.from(title, { opacity: 0, y: 36, duration: M.reveal_s, ease: 'power2.out' }, cues.title + 0.15);
  tl.from(mapTag, { opacity: 0, duration: M.reveal_s }, cues.title + 0.4);
  C.genericMap.dropPin(tl, map.pin, cues.pin);
  SW.drawOn(tl, circleA, cues.circle, 0.7);

  // Transition: push through the pin into the hall (a camera move, not a cut)
  const tr = M.transition_s;
  tl.to([titleBox, mapTag, inkA], { opacity: 0, duration: tr * 0.45, ease: 'power1.in' }, cues.zoom);
  tl.to(camA, { scale: 9, transformOrigin: `${pinX}px ${pinY}px`, duration: tr, ease: 'power3.in' }, cues.zoom);
  tl.to(shotA, { opacity: 0, duration: tr * 0.4, ease: 'none' }, cues.zoom + tr * 0.6);
  tl.to(shotB, { opacity: 1, duration: tr * 0.4, ease: 'none' }, cues.zoom + tr * 0.6);
  tl.fromTo(arriveB, { scale: 1.18, transformOrigin: `${w / 2}px ${h * 0.45}px` },
    { scale: 1, duration: tr * 1.3, ease: 'power3.out', transformOrigin: `${w / 2}px ${h * 0.45}px` }, cues.zoom + tr * 0.6);

  // Shot B: slow push-in towards the hero, parallax pan across the depth layers
  SW.pushIn(tl, camB, { start: cues.hall, dur: end - cues.hall, ox: L.hero.x, oy: L.hero.y - 250 });
  SW.parallax(tl, [sky, far, bldL, crowdL, heroL], { start: cues.hall, dur: end - cues.hall, dx: L.pan });
  tl.set(hero.place, { opacity: 0 }, 0);
  tl.set(hero.place, { opacity: 1 }, cues.walk);
  C.figure.walk(tl, hero, { start: cues.walk, dur: cues.hand - cues.walk - 0.35, fromDx: L.hero.fromDx });
  tl.fromTo(heroL.svg.querySelector('.hero-shadow'), { x: L.hero.fromDx }, { x: 0, duration: cues.hand - cues.walk - 0.35, ease: 'none' }, cues.walk);
  C.figure.raiseHand(tl, hero, cues.hand, 'R');
  SW.drawOn(tl, circleB, cues.mark, 0.6);
  tl.from(caption, { opacity: 0, y: 30, duration: M.reveal_s, ease: 'power2.out' }, cues.caption);
  tl.from(card, { opacity: 0, x: L.card.right ? 30 : -30, duration: M.reveal_s, ease: 'power2.out' }, cues.hall + 0.5);

  SW.assertTypeSizes(root, minPx);
  return { bld };
};
