// SW.components.figure: a flat editorial figure with no face (ARCHITECTURE.md §7a), rigged as
// nested SVG groups with pivots at hips, shoulders and elbows so GSAP can pose it.
// Origin is between the feet; the figure is about 210 units tall at scale 1, facing the viewer.
// Poses: walk (a fixed number of steps, never an idle loop) and raiseHand.
// SW.components.crowd builds a seeded group, so the same seed always gives the same people.
(function () {
  const SW = window.SW;
  // Rig geometry, shared by the drawing, the poses and anything that must point at a hand.
  const SHOULDER = { L: [-28, -166], R: [28, -166] }, UPPER = 46, FORE = 46;

  // a limb hanging from its pivot at (0, 0), rotatable with GSAP rotation + svgOrigin "0 0"
  function joint(parent, x, y) {
    const wrap = SW.el('g', { transform: `translate(${x} ${y})` }, parent);
    return SW.el('g', { class: 'joint' }, wrap);
  }
  function bar(parent, len, width, fill, T) {
    return SW.el('rect', { x: -width / 2, y: -width / 2, width, height: len + width, rx: width / 2, fill, stroke: T.ink, 'stroke-width': 2.2 }, parent);
  }

  SW.components.figure = function (parent, opts) {
    const T = SW.tokens.colours;
    const { x = 0, y = 0, scale = 1, coat = T.teal, trousers = T.ink, hair = true, flip = false, seed = 1 } = opts || {};
    const r = SW.rng(seed);
    const place = SW.el('g', { transform: `translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`, class: 'sw-figure' }, parent);
    const mover = SW.el('g', {}, place);       // GSAP moves this (walks); `place` keeps the layout
    const body = SW.el('g', {}, mover);        // GSAP bobs this
    const hipY = -96, shY = SHOULDER.L[1];

    const legL = joint(body, -11, hipY), legR = joint(body, 11, hipY);
    bar(legL, 94, 19, trousers, T); bar(legR, 94, 19, trousers, T);
    SW.el('ellipse', { cx: -4, cy: 96, rx: 14, ry: 6, fill: T.ink }, legL);
    SW.el('ellipse', { cx: 4, cy: 96, rx: 14, ry: 6, fill: T.ink }, legR);
    const armL = joint(body, SHOULDER.L[0], shY);
    // torso between the arms: drawn after the left arm, before the right, so arms read in depth
    SW.el('path', { d: `M-30 ${shY - 6} Q0 ${shY - 14} 30 ${shY - 6} L26 ${hipY + 6} L-26 ${hipY + 6} Z`, fill: coat, stroke: T.ink, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, body);
    SW.el('line', { x1: 0, y1: shY - 8, x2: 0, y2: hipY + 4, stroke: T.ink, 'stroke-width': 1.4, opacity: 0.45 }, body);
    const armR = joint(body, SHOULDER.R[0], shY);
    const parts = { legL, legR, armL, armR };
    for (const [side, arm] of [['L', armL], ['R', armR]]) {
      bar(arm, UPPER, 15, coat, T);
      const fore = joint(arm, 0, UPPER);
      bar(fore, FORE - 6, 13, coat, T);
      SW.el('circle', { cx: 0, cy: FORE, r: 8, fill: T.paper_shade, stroke: T.ink, 'stroke-width': 2 }, fore);
      parts['fore' + side] = fore;
    }
    // neck and head (no face, by design)
    SW.el('rect', { x: -6, y: shY - 22, width: 12, height: 14, fill: T.paper_shade, stroke: T.ink, 'stroke-width': 2 }, body);
    const head = SW.el('g', {}, body);
    SW.el('ellipse', { cx: 0, cy: shY - 42, rx: 19, ry: 22, fill: T.paper_shade, stroke: T.ink, 'stroke-width': 2.4 }, head);
    if (hair) {
      const top = shY - 42;
      const style = r.int(0, 2);
      const d = style === 0 ? `M-19 ${top} Q-20 ${top - 26} 0 ${top - 24} Q20 ${top - 26} 19 ${top} Q8 ${top - 12} -19 ${top} Z`
        : style === 1 ? `M-20 ${top + 6} Q-24 ${top - 28} 0 ${top - 25} Q24 ${top - 28} 20 ${top + 6} L16 ${top - 6} Q0 ${top - 14} -16 ${top - 6} Z`
          : `M-19 ${top - 4} Q-16 ${top - 27} 4 ${top - 24} Q22 ${top - 20} 19 ${top - 4} Q2 ${top - 16} -19 ${top - 4} Z`;
      SW.el('path', { d, fill: T.ink }, head);
    }
    // gentle default pose: arms slightly out
    gsap.set(armL, { rotation: 6, svgOrigin: '0 0' });
    gsap.set(armR, { rotation: -6, svgOrigin: '0 0' });
    return { place, mover, body, head, parts, scale, flip };
  };

  // Walk into place over `dur`, in whole steps, starting `fromDx` units away (in the parent's
  // space: positive = starts to the right of where it ends).
  SW.components.figure.walk = function (tl, fig, { start, dur, fromDx, steps }) {
    const n = steps || Math.max(2, Math.round(dur / 0.36));
    const step = dur / n;
    const swing = 24, armSwing = 16;
    const { legL, legR, armL, armR } = fig.parts;
    tl.fromTo(fig.mover, { x: fromDx / (fig.flip ? -fig.scale : fig.scale) }, { x: 0, duration: dur, ease: 'none' }, start);
    for (let i = 0; i < n; i++) {
      const t = start + i * step, s = i % 2 ? 1 : -1;
      tl.to(legL, { rotation: swing * s, svgOrigin: '0 0', duration: step, ease: 'sine.inOut' }, t);
      tl.to(legR, { rotation: -swing * s, svgOrigin: '0 0', duration: step, ease: 'sine.inOut' }, t);
      tl.to(armL, { rotation: -armSwing * s, svgOrigin: '0 0', duration: step, ease: 'sine.inOut' }, t);
      tl.to(armR, { rotation: armSwing * s, svgOrigin: '0 0', duration: step, ease: 'sine.inOut' }, t);
      tl.to(fig.body, { y: -6, duration: step / 2, ease: 'sine.out' }, t);
      tl.to(fig.body, { y: 0, duration: step / 2, ease: 'sine.in' }, t + step / 2);
    }
    // settle into a standing pose
    const end = start + dur;
    tl.to([legL, legR], { rotation: 0, svgOrigin: '0 0', duration: 0.25, ease: 'sine.out' }, end);
    tl.to(armL, { rotation: 6, svgOrigin: '0 0', duration: 0.25 }, end);
    tl.to(armR, { rotation: -6, svgOrigin: '0 0', duration: 0.25 }, end);
  };

  SW.components.figure.RAISED = { arm: 168, fore: -12 };   // degrees, for side 'L'; mirrored for 'R'
  // Where a hand is (in the figure's parent space) when the arm is posed at {arm, fore}.
  SW.components.figure.handAt = function (fig, side, pose) {
    const dir = side === 'L' ? 1 : -1, rad = (d) => (d * Math.PI) / 180;
    const a1 = rad(dir * pose.arm), a2 = rad(dir * (pose.arm + pose.fore));
    const [sx, sy] = SHOULDER[side];
    // rotate(θ) maps (0, L) to (-L sinθ, L cosθ)
    const lx = sx - UPPER * Math.sin(a1) - FORE * Math.sin(a2);
    const ly = sy + UPPER * Math.cos(a1) + FORE * Math.cos(a2);
    const m = fig.place.transform.baseVal.consolidate().matrix;
    return { x: m.a * lx + m.c * ly + m.e, y: m.b * lx + m.d * ly + m.f };
  };

  // Raise a hand above the head (side 'R' is the figure's right: screen right when it faces us).
  SW.components.figure.raiseHand = function (tl, fig, at, side) {
    const arm = fig.parts[side === 'L' ? 'armL' : 'armR'], fore = fig.parts[side === 'L' ? 'foreL' : 'foreR'];
    const dir = side === 'L' ? 1 : -1, P = SW.components.figure.RAISED;
    tl.to(arm, { rotation: dir * P.arm, svgOrigin: '0 0', duration: 0.55, ease: 'back.out(1.4)' }, at);
    tl.to(fore, { rotation: dir * P.fore, svgOrigin: '0 0', duration: 0.55, ease: 'back.out(1.4)' }, at + 0.05);
    tl.to(fig.head, { rotation: -dir * 4, svgOrigin: `0 -160`, duration: 0.5, ease: 'sine.out' }, at + 0.1);
  };

  // A seeded crowd standing along a line: varied coats, heights and facing.
  SW.components.crowd = function (parent, { seed, count, x0, x1, y, scale, exclude }) {
    const T = SW.tokens.colours;
    const r = SW.rng(seed);
    const coats = [T.slate, T.teal, T.ochre, T.slate, T.ink];
    const people = [];
    for (let i = 0; i < count; i++) {
      let x = x0 + ((x1 - x0) * (i + 0.5)) / count + r.range(-18, 18);
      if (exclude && Math.abs(x - exclude.x) < exclude.r) x += exclude.r * (x < exclude.x ? -1 : 1);
      people.push(SW.components.figure(parent, { x, y: y + r.range(-4, 4), scale: scale * r.range(0.9, 1.08),
        coat: r.pick(coats), trousers: r.pick([T.ink, T.slate]), hair: r() > 0.25, flip: r() > 0.5, seed: SW.seed('p' + seed + i) }));
    }
    return people;
  };
})();
