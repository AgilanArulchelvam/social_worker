// Reel Scenes 2-6 (reel script v1, p3-p12): the approved 50-voter town from above (youtube-coremap.js),
// exactly as approved (10 lots across, 5 down), across the middle of the portrait frame; the votes and the
// key points above it, the source below. The voters never move or change colour; only lines change.
// Counts asserted in code. Text stays inside the Reels safe zone (288-1248 down, 120-888 across).
(function () {
  const SW = window.SW, C = SW.components;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B', river: '#6FA3C0' };
  const must = (ok, msg) => { if (!ok) throw new Error('reel-map: ' + msg); };

  // ---- the approved town, turned ---------------------------------------------------------------------
  const GRID = ['RYYYYRRRYY', 'YYYYRYYRRR', 'YRYRRRYRRR', 'YRRYYRRRRR', 'YYRYYRYYYR'];
  const PACK = [
    [[7, 1], [7, 2], [7, 3], [8, 1], [8, 2], [8, 3], [9, 1], [9, 2], [9, 3], [9, 4]],
    [[3, 3], [3, 4], [4, 3], [4, 4], [5, 3], [5, 4], [6, 3], [6, 4], [7, 4], [8, 4]],
    [[4, 0], [5, 0], [5, 1], [5, 2], [6, 0], [6, 1], [6, 2], [7, 0], [8, 0], [9, 0]],
    [[1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [3, 2], [4, 1], [4, 2]],
    [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [1, 3], [1, 4], [2, 3], [2, 4]],
  ];
  const packOf = {}; PACK.forEach((cells, d) => cells.forEach(([c, r]) => { packOf[c + ',' + r] = d; }));
  const COLS = 10, ROWS = 5;
  const orig = (c, r) => [c, r];
  const vote = (pc, pr) => { const [c, r] = orig(pc, pr); return GRID[r][c]; };
  const MAPS = {
    bands: (c, r) => r,                                 // the approved row map: five rows of ten
    pack: (c, r) => packOf[c + ',' + r],
  };
  const tallyOf = (key) => {
    const t = [0, 1, 2, 3, 4].map(() => ({ Y: 0, R: 0, cells: [] }));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const d = MAPS[key](c, r); t[d][vote(c, r)]++; t[d].cells.push([c, r]); }
    return t;
  };
  const T3 = { bands: tallyOf('bands'), pack: tallyOf('pack') };
  must(GRID.join('').split('').filter((v) => v === 'Y').length === 25, '25 Yellow, 25 Red');
  must(Object.values(T3).every((t) => t.every((d) => d.Y + d.R === 10)), 'every district has 10 voters');
  must(T3.pack.map((d) => d.Y).join() === '0,7,6,6,6', 'packed: 10 Red in one district, Yellow wins the other four');
  const winY = T3.pack.filter((d) => d.Y > 5).length;
  must(winY === 4, 'Yellow 4 seats, Red 1');
  const FIRST = T3.bands.findIndex((d) => d.Y > 5);   // the district that lights up in Scene 2

  function edges(key, only) {
    const f = MAPS[key], E = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const d = f(c, r);
      if (c + 1 < COLS && f(c + 1, r) !== d && (only == null || d === only || f(c + 1, r) === only)) E.push([c + 1, r, c + 1, r + 1]);
      if (r + 1 < ROWS && f(c, r + 1) !== d && (only == null || d === only || f(c, r + 1) === only)) E.push([c, r + 1, c + 1, r + 1]);
      if (only != null && d === only) {
        if (c === 0) E.push([0, r, 0, r + 1]); if (c === COLS - 1) E.push([COLS, r, COLS, r + 1]);
        if (r === 0) E.push([c, 0, c + 1, 0]); if (r === ROWS - 1) E.push([c, ROWS, c + 1, ROWS]);
      }
    }
    return E;
  }
  function loop(E) {
    const key = (x, y) => x + ',' + y, left = E.slice(), pts = [[E[0][0], E[0][1]], [E[0][2], E[0][3]]];
    left.shift();
    while (left.length) {
      const [x, y] = pts[pts.length - 1];
      const i = left.findIndex((e) => key(e[0], e[1]) === key(x, y) || key(e[2], e[3]) === key(x, y));
      if (i < 0) break;
      const e = left.splice(i, 1)[0];
      pts.push(key(e[0], e[1]) === key(x, y) ? [e[2], e[3]] : [e[0], e[1]]);
    }
    return pts;
  }
  const bandLines = [1, 2, 3, 4].map((r) => [[0, r], [COLS, r]]);
  const packLoop = loop(edges('pack', 0));
  const restEdges = edges('pack').filter((e) => !edges('pack', 0).some((f) => f.join() === e.join()))
    .sort((a, b) => a[1] + a[0] * 0.3 - (b[1] + b[0] * 0.3));

  // ---- maths ---------------------------------------------------------------------------------------
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const io = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const out = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const ramp = (t, a, d, e = io) => e((t - a) / d);
  const lerp = (a, b, k) => a + (b - a) * k;
  const gold = (s) => `<b style="color:#E6BE66">${s}</b>`;
  const settle = (s) => (s <= 0 ? 0 : Math.exp(-6 * s) * Math.cos(2 * Math.PI * 2.4 * s));

  // ---- one scene builder; `plan(T, t)` gives the scene's beats in scene time -----------------------
  function mapScene(sceneId, plan) {
    return function (tl, ctx, layer, t) {
      const W = 1080, H = 1920;
      const T = (n) => t.p(n) - t.start;
      const END = t.end - t.start + 1.5;
      const K = plan(T, t);
      const canvas = SW.html('canvas', { width: W, height: H }, layer);
      Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
      const g = canvas.getContext('2d');

      // world: the approved lot size; the camera scales it into the frame
      const S = 132, MW = COLS * S, MH = ROWS * S;
      const gx = (c) => c * S, gy = (r) => r * S;
      const q = SW.rng(SW.seed('reel-map'));
      const ROOF = ['#5B6F86', '#4D6A69', '#6A6570', '#7A6457', '#56728F', '#5F7259', '#8A6A56'];
      const SKIN = ['#8A5A3C', '#C68B63', '#E1B48F', '#6B4430', '#B57A55', '#D9A27C'];
      const LOTS = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const w = 54 + q() * 16, d = 40 + q() * 10;
        LOTS.push({ c, r, v: vote(c, r), roof: ROOF[(q() * ROOF.length) | 0], skin: SKIN[(q() * SKIN.length) | 0],
          hx: gx(c) + 14 + q() * (S - 28 - w - 14), hy: gy(r) + 16 + q() * 6, w, d, ridgeV: q() < 0.35,
          tree: q() < 0.65 ? [gx(c) + (q() < 0.5 ? 26 : S - 26), gy(r) + 28 + q() * 26, 15 + q() * 7] : null,
          px: gx(c) + S / 2 + (q() - 0.5) * 30, py: gy(r) + S - 20 + (q() - 0.5) * 4 });
      }
      const OUTER = [];
      for (let i = 0; i < 220; i++) {
        const x = -900 + q() * (MW + 1800), y = -700 + q() * (MH + 1400);
        if (x > -46 && x < MW + 46 && y > -46 && y < MH + 46) continue;
        OUTER.push([x, y, 12 + q() * 16, q()]);
      }
      // the camera: the town centred in the frame's middle band; K.cam gives [scale, focus x, focus y]
      const BASE = 0.69, CY = 800;   // town centre on screen (y): about 91-989 across, 572-1028 down
      function cam(time) {   // the scene's own moves, plus a slow sway so the picture never stands still
        const [s, fx, fy] = K.cam ? K.cam(time) : [1, MW / 2, MH / 2], x = t.start + time;
        return { s: BASE * s * (1 + 0.018 * Math.sin((2 * Math.PI * x) / 9)), fx: fx + 22 * Math.sin((2 * Math.PI * x) / 13), fy: fy + 12 * Math.sin((2 * Math.PI * x) / 11) };
      }
      const toScreen = (Cm, x, y) => [(x - Cm.fx) * Cm.s + W / 2, (y - Cm.fy) * Cm.s + CY];

      function ground() {
        g.fillStyle = '#A9B488'; g.fillRect(-2400, -2400, MW + 4800, MH + 4800);
        const fq = SW.rng(SW.seed('reel-fields'));
        for (let i = 0; i < 40; i++) {
          const x = -1000 + fq() * (MW + 2000), y = -900 + fq() * (MH + 1800), w = 160 + fq() * 260, h = 90 + fq() * 160;
          g.fillStyle = ['#B3BC8E', '#9FAE80', '#C2BE8E', '#A5B58C'][(fq() * 4) | 0]; g.globalAlpha = 0.7; g.fillRect(x, y, w, h); g.globalAlpha = 1;
        }
        g.fillStyle = '#8E8A86'; g.fillRect(MW / 2 - 9, MH, 18, 900); g.fillRect(-900, gy(3) - 9, 900, 18);
        g.fillRect(-12, -12, MW + 24, MH + 24);
        for (const L of LOTS) {
          const x = gx(L.c) + 9, y = gy(L.r) + 9, s = S - 18;
          g.fillStyle = '#D8D2C4'; g.fillRect(x - 3, y - 3, s + 6, s + 6);
          g.fillStyle = (L.c + L.r) % 2 ? '#B7C496' : '#B1BF90'; g.fillRect(x, y, s, s);
          g.fillStyle = '#D9D0BE'; g.fillRect(L.hx + L.w / 2 - 6, L.hy + L.d, 12, y + s - (L.hy + L.d));
        }
      }
      // the river (Scene 5): from the top right, bending down the town's east side, out at the bottom
      const RIVER = [[MW + 420, -700], [MW + 150, -160], [MW + 70, 200], [MW + 150, 470], [MW + 90, 760], [MW + 300, MH + 1400]];
      function riverPath() { g.beginPath(); g.moveTo(...RIVER[0]); for (let i = 1; i < RIVER.length - 1; i++) { const m = [(RIVER[i][0] + RIVER[i + 1][0]) / 2, (RIVER[i][1] + RIVER[i + 1][1]) / 2]; g.quadraticCurveTo(RIVER[i][0], RIVER[i][1], m[0], m[1]); } g.lineTo(...RIVER[RIVER.length - 1]); }
      function river(time) {
        const k = K.river == null ? 0 : ramp(time, K.river, 0.9);
        if (k <= 0) return;
        g.globalAlpha = k; g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = '#5C8AA6'; g.lineWidth = 110; riverPath(); g.stroke();
        g.strokeStyle = P.river; g.lineWidth = 92; riverPath(); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 6; g.setLineDash([40, 60]); g.lineDashOffset = -time * 40; riverPath(); g.stroke(); g.setLineDash([]);
        g.globalAlpha = 1;
        const b = K.bank == null ? 0 : ramp(time, K.bank, 1.4);
        if (b > 0) { g.save(); g.translate(-78, 0); g.setLineDash([4000 * b, 6000]);
          g.globalAlpha = 0.55; g.strokeStyle = '#FFF8EA'; g.lineWidth = 19; riverPath(); g.stroke();
          g.globalAlpha = 1; g.strokeStyle = P.mid; g.lineWidth = 11; riverPath(); g.stroke(); g.restore(); g.setLineDash([]); }
      }
      function tree(x, y, r, dark) {
        g.fillStyle = 'rgba(16,30,39,0.22)'; g.beginPath(); g.ellipse(x + r * 0.45, y + r * 0.55, r, r * 0.9, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = dark ? '#5E7F4E' : '#6E9257'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,248,220,0.22)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.55, 0, Math.PI * 2); g.fill();
      }
      function house(L) {
        const { hx: x, hy: y, w, d } = L;
        g.fillStyle = 'rgba(16,30,39,0.25)'; g.fillRect(x + 9, y + 11, w, d);
        g.fillStyle = L.roof; g.fillRect(x, y, w, d);
        g.fillStyle = 'rgba(255,248,230,0.22)'; if (L.ridgeV) g.fillRect(x, y, w / 2, d); else g.fillRect(x, y, w, d / 2);
        g.strokeStyle = 'rgba(16,30,39,0.55)'; g.lineWidth = 2; g.strokeRect(x, y, w, d);
        g.beginPath(); if (L.ridgeV) { g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + d); } else { g.moveTo(x, y + d / 2); g.lineTo(x + w, y + d / 2); } g.stroke();
      }
      function voter(L, time) {
        const x = L.px, y = L.py, shirt = L.v === 'Y' ? P.ochre : P.terra;
        const pulse = K.pulse == null ? 0 : ramp(time, K.pulse, 0.3, out) * (1 - ramp(time, K.pulse + 0.9, 0.5));
        if (pulse > 0) { g.strokeStyle = `rgba(255,248,230,${0.9 * pulse})`; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y - 4, 26 + 6 * pulse, 13 + 3 * pulse, 0, 0, Math.PI * 2); g.stroke(); }
        g.fillStyle = 'rgba(16,30,39,0.3)'; g.beginPath(); g.ellipse(x + 12, y + 2, 20, 8, -0.35, 0, Math.PI * 2); g.fill();
        g.fillStyle = shirt; g.strokeStyle = P.mid; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(x - 15, y); g.lineTo(x - 15, y - 24); g.quadraticCurveTo(x - 15, y - 35, x, y - 35); g.quadraticCurveTo(x + 15, y - 35, x + 15, y - 24); g.lineTo(x + 15, y); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = L.skin; g.beginPath(); g.arc(x, y - 46, 11, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      function stroke(pts, k, a, wid) {
        if (k <= 0 || a <= 0) return;
        const P2 = pts.map(([c, r]) => [gx(c), gy(r)]);
        let len = 0; const seg = [];
        for (let i = 1; i < P2.length; i++) { const l = Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); seg.push(l); len += l; }
        const left = len * k;
        const path = () => { g.beginPath(); g.moveTo(...P2[0]); let rem = left; for (let i = 1; i < P2.length && rem > 0; i++) { const f = Math.min(1, rem / seg[i - 1]); g.lineTo(lerp(P2[i - 1][0], P2[i][0], f), lerp(P2[i - 1][1], P2[i][1], f)); rem -= seg[i - 1]; } };
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.globalAlpha = a * 0.55; g.strokeStyle = '#FFF8EA'; g.lineWidth = wid + 8; path(); g.stroke();
        g.globalAlpha = a; g.strokeStyle = P.mid; g.lineWidth = wid; path(); g.stroke(); g.globalAlpha = 1;
      }
      function washes(time) {
        for (const w of K.wash(time)) {
          if (w.k <= 0) continue;
          const d = T3[w.key][w.d], col = w.col || (d.Y > 5 ? P.ochre : P.terra);
          g.fillStyle = col; g.globalAlpha = (w.max || 0.42) * w.k;
          for (const [c, r] of d.cells) g.fillRect(gx(c), gy(r), S, S);
          g.globalAlpha = 1;
        }
      }
      function frame(time) {
        const Cm = cam(time);
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
        g.setTransform(Cm.s, 0, 0, Cm.s, W / 2 - Cm.fx * Cm.s, CY - Cm.fy * Cm.s);
        ground();
        river(time);
        for (const o of OUTER) tree(o[0], o[1], o[2], o[3] < 0.4);
        washes(time);
        for (const L of LOTS) house(L);
        for (const L of LOTS) if (L.tree) tree(...L.tree, (L.c + L.r) % 3 === 0);
        for (const L of LOTS) voter(L, time);
        const lim = K.limit ? K.limit(time) : 1;
        if (lim > 0) stroke([[0, 0], [COLS, 0], [COLS, ROWS], [0, ROWS], [0, 0]], 1, lim, 9);
        for (const L of K.lines(time)) stroke(L.pl, L.k, L.a, L.bold ? 11 : 9);
        g.setTransform(1, 0, 0, 1, 0, 0);
        const v = g.createRadialGradient(W * 0.5, H * 0.42, H * 0.3, W * 0.5, H * 0.5, H * 0.75);
        v.addColorStop(0, 'rgba(16,30,39,0)'); v.addColorStop(1, 'rgba(16,30,39,0.5)');
        g.fillStyle = v; g.fillRect(0, 0, W, H);
        overlay(time, Cm);
      }

      // ---- words: inside the safe zone -------------------------------------------------------------
      const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
      const dark = { background: 'rgba(16,30,39,0.88)', color: P.paper, borderRadius: '12px', boxShadow: '0 8px 22px rgba(0,0,0,0.3)' };
      const dot = (c) => `<span style="display:inline-block;width:0.62em;height:0.62em;border-radius:50%;background:${c};box-shadow:0 0 0 3px #FFF4D8 inset;margin:0 0.22em 0 0;vertical-align:-0.02em"></span>`;
      const num = (v, c) => `<b style="color:${c}">${v}</b>`;
      // top band: the votes, then the seats when known
      const score = box({ ...dark, left: '50%', top: '300px', padding: '8px 28px', font: '600 56px var(--font-text)', transform: 'translateX(-50%)' });
      const scoreHTML = (sy, sr) => `${dot(P.ochre)}${num(25, P.ochre)} ${dot(P.terra)}${num(25, P.terraLt)}` +
        (sy == null ? '' : ` <span style="opacity:.55">·</span> Seats ${num(sy, P.ochre)}<span style="opacity:.6">–</span>${num(sr, P.terraLt)}`);
      // labels: a card at the bottom of the safe zone (as the YouTube film's key points)
      const cards = (K.cards || []).map(([a, b, html, pos]) => {
        const e = box({ ...dark, borderRadius: '6px', borderLeft: '6px solid #E6BE66', padding: '14px 26px 16px', font: '600 56px/1.15 var(--font-text)', color: '#FFF8EA', whiteSpace: 'normal', width: 'max-content', maxWidth: '768px', boxSizing: 'border-box',
          left: '120px', top: pos === 'low' ? '412px' : '392px' });
        e.innerHTML = html; return { a, b, e };
      });
      const titles = (K.titles || []).map(([a, b, html, top, size]) => {
        const e = box({ left: '120px', width: '768px', top: `${top}px`, whiteSpace: 'normal', textAlign: 'center', font: `700 ${size || 96}px/1.05 var(--font-display)`, color: '#FFF8EA', textShadow: '0 3px 24px rgba(16,30,39,0.85)' });
        e.innerHTML = html; return { a, b, e };
      });
      const src = K.source ? box({ left: '120px', top: '1080px', width: '768px', whiteSpace: 'normal', font: '500 56px/1.15 var(--font-text)', color: 'rgba(255,248,234,0.88)', textShadow: '0 2px 12px rgba(16,30,39,0.9)' }) : null;
      if (src) src.textContent = K.source[2];
      const chip = () => box({ ...dark, borderRadius: '40px', padding: '2px 18px', font: '600 56px var(--font-data)', left: 0, top: 0 });
      const chipHTML = (d) => `${num(d.Y, P.ochre)}<span style="opacity:.7">–</span>${num(d.R, P.terraLt)}`;
      const anchors = { pack: T3.pack.map((d) => { const n = d.cells.length; return [d.cells.reduce((s, [c]) => s + c + 0.5, 0) / n, d.cells.reduce((s, [, r]) => s + r + 0.5, 0) / n]; }), bands: T3.bands.map((d) => [COLS + 0.15, d.cells[0][1] + 0.5]) };
      const CH = (K.chips || []).map(([key, d, a, b]) => { const e = chip(); e.innerHTML = chipHTML(T3[key][d]); return { key, d, a, b, e }; });
      function place(e, x, y, o, pop) {
        e.style.opacity = o.toFixed(3);
        e.style.transform = `translate(-50%, -50%) translate(${Math.min(Math.max(x, 214), 796).toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 + 0.06 * pop).toFixed(3)})`;
      }
      const show = (time, a, b) => ramp(time, a, 0.35, out) * (1 - ramp(time, b - 0.3, 0.3));
      function overlay(time, Cm) {
        const so = K.score ? K.score(time) : null;
        if (so) { const html = scoreHTML(so.seats && so.seats[0], so.seats && so.seats[1]); if (score.innerHTML !== html) score.innerHTML = html; score.style.opacity = so.o.toFixed(3); }
        for (const c of cards) c.e.style.opacity = show(time, c.a, c.b).toFixed(3);
        for (const c of titles) { const o = show(time, c.a, c.b); c.e.style.opacity = o.toFixed(3); c.e.style.transform = `translateY(${((1 - ramp(time, c.a, 0.5, out)) * 24).toFixed(1)}px)`; }
        if (src) src.style.opacity = show(time, K.source[0], K.source[1]).toFixed(3);
        for (const c of CH) { const [ax, ay] = anchors[c.key][c.d], [x, y] = toScreen(Cm, gx(ax), gy(ay)); place(c.e, x, y, show(time, c.a, c.b), settle(time - c.a - 0.35)); }
      }

      const tick = { v: 0 };
      tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
      if (K.after) K.after(tl, ctx, layer, t);
    };
  }

  const none = () => [];
  const all = (time) => [];
  const score = (o, seats) => (time) => ({ o: typeof o === 'function' ? o(time) : o, seats: typeof seats === 'function' ? seats(time) : seats });
  const drift = (time, end, s0 = 1, s1 = 1.03) => lerp(s0, s1, clamp(time / end));
  const PKC = [anchors0()[0] * 132, anchors0()[1] * 132];
  function anchors0() { const d = T3.pack[0], n = d.cells.length; return [d.cells.reduce((s, [c]) => s + c + 0.5, 0) / n, d.cells.reduce((s, [, r]) => s + r + 0.5, 0) / n]; }
  const MID = [COLS * 66, ROWS * 66];

  // Scene 2 (p3-p4): five districts draw in as bands; one counts its votes and wins its seat
  SW.SCENES.s02_districts = mapScene('s02_districts', (T, t) => {
    const end = t.end - t.start, draw = T(3) + 0.3, win = T(4) + 0.4;
    return {
      cam: (time) => [drift(time, end + 1.5), MID[0] - 40 * ramp(time, win - 0.6, 1.4), MID[1]],
      lines: (time) => bandLines.map((pl, i) => ({ pl, k: ramp(time, draw + i * 0.25, 0.8), a: 1 })),
      wash: (time) => [{ key: 'bands', d: FIRST, k: ramp(time, win, 0.6) }],
      pulse: win - 0.2,
      chips: [['bands', FIRST, win + 0.2, end + 1.5]],
      score: score(1),
      cards: [[T(3) + 0.15, T(4), `${gold('5 districts')} · 1 seat each`], [T(4) + 0.15, end + 1.5, `Most votes ${gold('wins the seat')}`]],
      source: [T(3) + 0.4, end + 1.5, 'Source: Wikipedia'],
    };
  });

  // Scene 3 (p5-p7): packing, cracking, Yellow 4 seats to 1
  SW.SCENES.s03_pack_crack = mapScene('s03_pack_crack', (T, t) => {
    const end = t.end - t.start, loopAt = T(5) + 2.4, packWin = T(5) + 4.4, rest = T(6) + 0.2, counts = T(6) + 3.2, winAt = T(7) + 1.4;
    const restOrder = [1, 2, 3, 4];
    return {
      cam: (time) => { const p = ramp(time, loopAt - 0.6, 1.6) * (1 - ramp(time, rest - 0.2, 1.4)); return [1 + 0.07 * p, lerp(MID[0], PKC[0], 0.2 * p), lerp(MID[1], PKC[1], 0.3 * p)]; },
      lines: (time) => {
        const L = bandLines.map((pl) => ({ pl, k: 1, a: 1 - ramp(time, 0.3, 0.6) }));
        L.push({ pl: packLoop, k: ramp(time, loopAt, 1.6), a: 1, bold: true });
        restEdges.forEach((e, i) => L.push({ pl: [[e[0], e[1]], [e[2], e[3]]], k: ramp(time, rest + (i / restEdges.length) * 1.8, 0.3), a: 1 }));
        return L;
      },
      wash: (time) => [{ key: 'pack', d: 0, k: ramp(time, packWin, 0.5) }].concat(restOrder.map((d, i) => ({ key: 'pack', d, k: ramp(time, winAt + i * 0.45, 0.5) }))),
      chips: [['pack', 0, packWin, end + 1.5]].concat(restOrder.map((d, i) => ['pack', d, counts + i * 0.35, end + 1.5])),
      score: score(1, (time) => (time >= winAt + 1.9 ? [4, 1] : null)),
      cards: [[T(5) + 0.15, rest - 0.2, `${gold('PACKING:')} 10 Red voters in one district`], [rest, winAt - 0.1, `${gold('CRACKING:')} the other 15 split over four`], [winAt, end + 1.5, `Yellow ${gold('4')} · Red ${gold('1')}`]],
      source: [T(5) + 0.4, end + 1.5, 'Source: Brennan Center for Justice; Wikipedia'],
    };
  });

  const packedLines = (a = () => 1) => (time) => [{ pl: packLoop, k: 1, a: a(time), bold: true }].concat(restEdges.map((e) => ({ pl: [[e[0], e[1]], [e[2], e[3]]], k: 1, a: a(time) })));
  const packedWash = (k = () => 1) => (time) => [0, 1, 2, 3, 4].map((d) => ({ key: 'pack', d, k: k(time) }));

  // Scene 4 (p8-p9): only the lines moved; the name
  SW.SCENES.s04_name = mapScene('s04_name', (T, t) => {
    const end = t.end - t.start;
    return {
      cam: (time) => [drift(time, end + 1.5, 1.0, 0.96), MID[0], MID[1]],
      lines: packedLines(), wash: packedWash(), pulse: T(8) + 0.2,
      score: score((time) => 1 - ramp(time, T(9) - 0.3, 0.4), [4, 1]),
      cards: [[T(8) + 0.15, T(9) - 0.1, `Same votes · ${gold('only the lines moved')}`], [T(9) + 0.9, end + 1.5, `Drawing the lines ${gold('to help one side')}`, 'low']],
      titles: [[T(9) + 0.1, end + 1.5, 'GERRYMANDERING', 296, 74]],
      source: [T(9) + 0.9, end + 1.5, 'Source: Brennan Center for Justice'],
    };
  });

  // Scene 5 (p10-p11): a safe seat; an odd shape for a good reason (the river)
  SW.SCENES.s05_why = mapScene('s05_why', (T, t) => {
    const end = t.end - t.start, riv = T(11) + 0.1;
    return {
      cam: (time) => { const p = ramp(time, 0.2, 1.4) * (1 - ramp(time, riv - 0.4, 1.4)); const r = ramp(time, riv - 0.4, 1.6);
        return [1 + 0.05 * p - 0.06 * r, MID[0] + 330 * r, MID[1]]; },
      lines: packedLines((time) => 1 - ramp(time, riv - 0.3, 0.5)),
      limit: (time) => 1 - ramp(time, riv - 0.3, 0.5),
      wash: (time) => [{ key: 'pack', d: 1, k: ramp(time, 0.4, 0.8) * (1 - ramp(time, riv - 0.3, 0.5)), max: 0.78 }],
      river: riv, bank: riv + 0.9,
      score: score((time) => 1 - ramp(time, riv - 0.3, 0.4), [4, 1]),
      cards: [[T(10) + 0.15, riv - 0.2, `Result ${gold('almost certain')} before election day`], [riv + 0.2, end + 1.5, `An odd shape ${gold('alone proves nothing')}`]],
      chips: [['pack', 1, 0.6, riv - 0.2]],
      source: [T(10) + 0.4, end + 1.5, 'Source: Brennan Center for Justice'],
      after(tl, ctx, layer) { /* the river line: the town limit redraws along the water (lines() above) */ },
    };
  });

  // Scene 6 (p12): the lines fade, the voters stay; the question; the end card
  SW.SCENES.s06_your_turn = mapScene('s06_your_turn', (T, t) => {
    const end = t.end - t.start;
    const endAt = Math.max(2.6, end - 1.9);
    return {
      cam: (time) => [drift(time, end + 1.5, 0.96, 0.88), MID[0], MID[1]],
      lines: packedLines((time) => 1 - ramp(time, 0.2, 1.2)), limit: (time) => 1 - ramp(time, 0.2, 1.2),
      wash: none,
      titles: [[0.3, endAt, 'Who should draw<br>the lines?', 330, 88]],
      after(tl, ctx, layer, t) {
        const e = C.endCard(layer, { ctx, line: 'Full story on YouTube' });
        e.layout();
        tl.set(e.el, { opacity: 0 }, 0);
        tl.to(e.el, { opacity: 1, duration: 0.3 }, t.start + endAt);
        e.show(tl, t.start + endAt);
        const shade = SW.html('div', {}, layer);
        Object.assign(shade.style, { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', background: 'rgba(16,30,39,0.82)', opacity: 0 });
        layer.insertBefore(shade, e.el);
        tl.to(shade, { opacity: 1, duration: 0.4 }, t.start + endAt - 0.2);
      },
    };
  });
})();
