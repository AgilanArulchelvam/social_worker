// Packing and cracking test (script v1, Scene 4, p38-p49) on the approved core map (youtube-coremap.js):
// the same town, the same 50 voters, the packed map (Yellow 4-1). Packing: the ten Red voters in one
// district; six would win it, four are extra and buy nothing. Cracking: a neighbourhood of seven Red
// voters is cut by the lines into three pieces, each too few to win. Then both named together, and
// Yellow's 50% of votes against 80% of seats. Pure function of time; counts asserted in code.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B' };
  const must = (ok, msg) => { if (!ok) throw new Error('youtube-packcrack: ' + msg); };

  // ---- the town: 10 columns x 5 rows of lots, one voter each --------------------------------------
  const COLS = 10, ROWS = 5;
  const GRID = ['RYYYYRRRYY', 'YYYYRYYRRR', 'YRYRRRYRRR', 'YRRYYRRRRR', 'YYRYYRYYYR'];
  const vote = (c, r) => GRID[r][c];
  const MAPS = {
    rows: (c, r) => r,
    cols: (c, r) => (c / 2) | 0,
    pack: (() => {
      const D = [
        [[7, 1], [7, 2], [7, 3], [8, 1], [8, 2], [8, 3], [9, 1], [9, 2], [9, 3], [9, 4]],
        [[3, 3], [3, 4], [4, 3], [4, 4], [5, 3], [5, 4], [6, 3], [6, 4], [7, 4], [8, 4]],
        [[4, 0], [5, 0], [5, 1], [5, 2], [6, 0], [6, 1], [6, 2], [7, 0], [8, 0], [9, 0]],
        [[1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [3, 2], [4, 1], [4, 2]],
        [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [1, 3], [1, 4], [2, 3], [2, 4]],
      ];
      const m = {}; D.forEach((cells, d) => cells.forEach(([c, r]) => { m[c + ',' + r] = d; }));
      return (c, r) => m[c + ',' + r];
    })(),
  };
  const tallyOf = (key) => {
    const t = [0, 1, 2, 3, 4].map(() => ({ Y: 0, R: 0, cells: [] }));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const d = MAPS[key](c, r); t[d][vote(c, r)]++; t[d].cells.push([c, r]); }
    return t;
  };
  const T3 = { rows: tallyOf('rows'), cols: tallyOf('cols'), pack: tallyOf('pack') };
  const ys = (k) => T3[k].map((d) => d.Y).join(',');
  must(GRID.join('').split('').filter((v) => v === 'Y').length === 25, '25 Yellow, 25 Red');
  must(Object.values(T3).every((t) => t.every((d) => d.Y + d.R === 10)), 'every district has 10 voters');
  must(ys('rows') === '6,6,3,3,7', 'rows: Yellow wins 3-2');
  must(ys('cols') === '7,7,4,4,3', 'columns: Red wins 3-2');
  must(ys('pack') === '0,7,6,6,6', 'packed: 10 Red in one district, Yellow wins the other four');
  const seats = (k) => { const y = T3[k].filter((d) => d.Y > 5).length; return [y, 5 - y]; };
  must(seats('rows').join() === '3,2' && seats('cols').join() === '2,3' && seats('pack').join() === '4,1', 'seat results');

  // district boundary edges in grid units: [x1, y1, x2, y2]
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
  function loop(E) {   // chain a closed boundary's edges into one ordered polyline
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

  // ---- maths ---------------------------------------------------------------------------------------
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const io = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const out = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const ramp = (t, a, d, e = io) => e((t - a) / d);
  const lerp = (a, b, k) => a + (b - a) * k;
  const settle = (s) => (s <= 0 ? 0 : Math.exp(-6 * s) * Math.cos(2 * Math.PI * 2.4 * s));


  SW.SCENES.packcrack = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const END = t.end - t.start + 1.5;

    // ---- the beats (scene time) ------------------------------------------------------------------
    const K = {
      packIn: T(39), need: T(40) + 1.2, huge: T(41), extra: T(42),
      crackIn: T(43), group: T(44), cut: T(44) + 2.2, tooFew: T(45), lose: T(46),
      both: T(47), tags: T(48), result: T(49),
    };

    // ---- layout: the town and the world around it (pixels) -----------------------------------------
    const S = 132, X0 = 118, Y0 = 258, MW = COLS * S, MH = ROWS * S;   // town 118..1438 x 258..918
    const gx = (c) => X0 + c * S, gy = (r) => Y0 + r * S;
    const q = SW.rng(SW.seed('coremap'));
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
    const OUTER = [];   // trees and fields around the town
    for (let i = 0; i < 160; i++) {
      const x = -40 + q() * (W + 80), y = -40 + q() * (H + 80);
      if (x > X0 - 46 && x < X0 + MW + 46 && y > Y0 - 46 && y < Y0 + MH + 46) continue;
      OUTER.push([x, y, 12 + q() * 16, q()]);
    }

    // the packed district (D0) and the Red neighbourhood that the lines crack
    const PACKED = T3.pack[0].cells;
    const NEED = 6;                                              // votes needed to win a district of 10
    const G = [[4, 1], [3, 2], [4, 2], [5, 2], [5, 3], [6, 3], [5, 4]];
    must(G.every(([c, r]) => vote(c, r) === 'R'), 'the cracked neighbourhood is all Red');
    const pieces = {}; G.forEach(([c, r]) => { const d = MAPS.pack(c, r); (pieces[d] = pieces[d] || []).push([c, r]); });
    must(Object.keys(pieces).length === 3 && Object.values(pieces).every((p) => p.length < NEED), 'the neighbourhood is split into 3 pieces, each too few to win');
    const CRACKED = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (vote(c, r) === 'R' && MAPS.pack(c, r) !== 0) CRACKED.push([c, r]);
    must(CRACKED.length === 15, '15 Red voters outside the packed district');
    const lotAt = (c, r) => LOTS[r * COLS + c];
    const inSet = (set, c, r) => set.some(([a, b]) => a === c && b === r);
    const packRank = (c, r) => PACKED.findIndex(([a, b]) => a === c && b === r);   // first 6 win it, last 4 are extra

    const MC = [X0 + MW / 2, Y0 + MH / 2];
    const PKC = PACKED.reduce((a, [c, r]) => [a[0] + gx(c + 0.5) / 10, a[1] + gy(r + 0.5) / 10], [0, 0]);
    const GC = G.reduce((a, [c, r]) => [a[0] + gx(c + 0.5) / G.length, a[1] + gy(r + 0.5) / G.length], [0, 0]);
    function cam(time) {
      const a = ramp(time, K.packIn, 1.4) * (1 - ramp(time, K.crackIn - 0.2, 1.2));
      const b = ramp(time, K.crackIn, 1.4) * (1 - ramp(time, K.both - 0.2, 1.4));
      const s = 1.0 + 0.03 * a + 0.03 * b + 0.01 * ramp(time, 0, END, (x) => x);
      return { s, fx: MC[0] + 0.05 * a * (PKC[0] - MC[0]) + 0.05 * b * (GC[0] - MC[0]), fy: MC[1] + 0.05 * a * (PKC[1] - MC[1]) + 0.05 * b * (GC[1] - MC[1]) };
    }
    const toScreen = (C, x, y) => [(x - C.fx) * C.s + MC[0], (y - C.fy) * C.s + MC[1]];

    // ---- drawing -------------------------------------------------------------------------------------
    // ---- drawing -------------------------------------------------------------------------------------
    function ground() {
      g.fillStyle = '#A9B488'; g.fillRect(-200, -200, W + 400, H + 400);
      // field strips around the town
      const fq = SW.rng(SW.seed('fields'));
      for (let i = 0; i < 26; i++) {
        const x = -100 + fq() * (W + 100), y = -100 + fq() * (H + 100), w = 160 + fq() * 260, h = 90 + fq() * 160;
        g.fillStyle = ['#B3BC8E', '#9FAE80', '#C2BE8E', '#A5B58C'][(fq() * 4) | 0]; g.globalAlpha = 0.7; g.fillRect(x, y, w, h); g.globalAlpha = 1;
      }
      // the road into town
      g.fillStyle = '#8E8A86'; g.fillRect(X0 - 200, Y0 + MH / 2 - 9 + 3 * S / 2 - S * 1.5, 200, 18);
      g.fillRect(X0 + MW, Y0 + S * 2 - 9 + S / 2 - S / 2, 600, 18);
      // the town: streets everywhere, lots on top
      g.fillStyle = '#8E8A86'; g.fillRect(X0 - 12, Y0 - 12, MW + 24, MH + 24);
      for (const L of LOTS) {
        const x = gx(L.c) + 9, y = gy(L.r) + 9, s = S - 18;
        g.fillStyle = '#D8D2C4'; g.fillRect(x - 3, y - 3, s + 6, s + 6);          // pavement
        g.fillStyle = (L.c + L.r) % 2 ? '#B7C496' : '#B1BF90'; g.fillRect(x, y, s, s);  // garden
        g.fillStyle = '#D9D0BE'; g.fillRect(L.hx + L.w / 2 - 6, L.hy + L.d, 12, y + s - (L.hy + L.d)); // path
      }
    }
    function tree(x, y, r, dark) {
      g.fillStyle = 'rgba(16,30,39,0.22)'; g.beginPath(); g.ellipse(x + r * 0.45, y + r * 0.55, r, r * 0.9, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = dark ? '#5E7F4E' : '#6E9257'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,248,220,0.22)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.55, 0, Math.PI * 2); g.fill();
    }
    function house(L) {
      const { hx: x, hy: y, w, d } = L;
      g.fillStyle = 'rgba(16,30,39,0.25)'; g.fillRect(x + 9, y + 11, w, d);          // sun shadow
      g.fillStyle = L.roof; g.fillRect(x, y, w, d);
      g.fillStyle = 'rgba(255,248,230,0.22)';                                       // sunlit slope
      if (L.ridgeV) g.fillRect(x, y, w / 2, d); else g.fillRect(x, y, w, d / 2);
      g.strokeStyle = 'rgba(16,30,39,0.55)'; g.lineWidth = 2; g.strokeRect(x, y, w, d);
      g.beginPath(); if (L.ridgeV) { g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + d); } else { g.moveTo(x, y + d / 2); g.lineTo(x + w, y + d / 2); } g.stroke();
    }
    function blend(a, b, k) {
      const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
      const x = h(a), y = h(b);
      return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join('');
    }
    function voter(L, time) {
      const x = L.px, y = L.py;
      let col = L.v === 'Y' ? P.ochre : P.terra, alpha = 1;
      const rk = packRank(L.c, L.r);
      if (rk >= NEED) { const k = ramp(time, K.extra + (rk - NEED) * 0.15, 0.5) * (1 - ramp(time, K.crackIn, 0.6)); col = blend(col, '#B9B2AA', 0.75 * k); alpha = 1 - 0.35 * k; }
      g.globalAlpha = alpha;
      g.fillStyle = 'rgba(16,30,39,0.3)'; g.beginPath(); g.ellipse(x + 12, y + 2, 20, 8, -0.35, 0, Math.PI * 2); g.fill();
      g.fillStyle = col; g.strokeStyle = P.mid; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x - 13, y - 22); g.quadraticCurveTo(x - 13, y - 32, x, y - 32); g.quadraticCurveTo(x + 13, y - 32, x + 13, y - 22); g.lineTo(x + 13, y); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = L.skin; g.beginPath(); g.arc(x, y - 42, 10, 0, Math.PI * 2); g.fill(); g.stroke();
      g.globalAlpha = 1;
      // a tick over the six votes that are enough to win the packed district
      if (rk >= 0 && rk < NEED) {
        const k = ramp(time, K.need + rk * 0.22, 0.3, out) * (1 - ramp(time, K.crackIn, 0.6));
        if (k > 0) {
          const cx = x + 22, cy = y - 58, s = 0.6 + 0.4 * k;
          g.globalAlpha = k; g.fillStyle = P.paper; g.strokeStyle = P.mid; g.lineWidth = 2.5;
          g.beginPath(); g.arc(cx, cy, 15 * s, 0, Math.PI * 2); g.fill(); g.stroke();
          g.strokeStyle = '#2F6B4F'; g.lineWidth = 4; g.lineCap = 'round';
          g.beginPath(); g.moveTo(cx - 7 * s, cy); g.lineTo(cx - 2 * s, cy + 6 * s); g.lineTo(cx + 8 * s, cy - 6 * s); g.stroke(); g.globalAlpha = 1;
        }
      }
      // rings: the 15 cracked Red voters, then everyone Red in the closing
      const ring = inSet(CRACKED, L.c, L.r) ? ramp(time, K.lose, 0.4, out) * (1 - ramp(time, K.both, 0.5)) : 0;
      if (ring > 0) { g.strokeStyle = `rgba(255,248,230,${0.95 * ring})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y - 4, 26, 13, 0, 0, Math.PI * 2); g.stroke(); }
    }
    function washes(time) {
      T3.pack.forEach((d, i) => {
        g.fillStyle = d.Y > 5 ? P.ochre : P.terra; g.globalAlpha = 0.42;
        for (const [c, r] of d.cells) g.fillRect(gx(c), gy(r), S, S);
      });
      g.globalAlpha = 1;
    }
    function strokePath(pts, a, wid) {
      g.lineCap = 'round'; g.lineJoin = 'round';
      const path = () => { g.beginPath(); pts.forEach(([c, r], i) => (i ? g.lineTo(gx(c), gy(r)) : g.moveTo(gx(c), gy(r)))); };
      g.globalAlpha = a * 0.55; g.strokeStyle = '#FFF8EA'; g.lineWidth = wid + 7; path(); g.stroke();
      g.globalAlpha = a; g.strokeStyle = P.mid; g.lineWidth = wid; path(); g.stroke(); g.globalAlpha = 1;
    }
    const PACK_EDGES = edges('pack');
    function lines(time) {
      strokePath([[0, 0], [COLS, 0], [COLS, ROWS], [0, ROWS], [0, 0]], 1, 8);
      // the cut: the lines that slice the neighbourhood flash thicker
      const cutK = ramp(time, K.cut, 0.3, out) * (1 - ramp(time, K.cut + 1.6, 0.6));
      for (const e of PACK_EDGES) {
        const touches = G.some(([c, r]) => (e[0] === e[2] ? (e[0] === c || e[0] === c + 1) && e[1] === r : (e[1] === r || e[1] === r + 1) && e[0] === c));
        strokePath([[e[0], e[1]], [e[2], e[3]]], 1, 8 + (touches ? 6 * cutK : 0));
      }
    }
    // the Red neighbourhood: one soft shape, then cut into pieces by the district lines
    const blob = document.createElement('canvas'); blob.width = W; blob.height = H; const bg = blob.getContext('2d');
    function neighbourhood(time, C) {
      const k = ramp(time, K.group, 0.8, out) * (1 - ramp(time, K.both, 0.6));
      if (k <= 0) return;
      const split = ramp(time, K.cut + 0.3, 0.8);
      bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, W, H);
      bg.setTransform(C.s, 0, 0, C.s, MC[0] - C.fx * C.s, MC[1] - C.fy * C.s);
      for (const [d, cells] of Object.entries(pieces)) {
        bg.save();
        // each piece is held inside its own district, pulled back from the lines as they cut
        const inset = 14 * split;
        bg.beginPath();
        const m = 66 * (1 - split); for (const [c, r] of T3.pack[d].cells) bg.rect(gx(c) - m, gy(r) - m, S + 2 * m, S + 2 * m);
        bg.clip();
        bg.fillStyle = P.terra;
        for (const [c, r] of cells) { const L = lotAt(c, r); bg.beginPath(); bg.arc(L.px, L.py - 18, 96 - inset, 0, Math.PI * 2); bg.fill(); }
        bg.restore();
      }
      // carve the cut lines out of the shape
      if (split > 0) {
        bg.globalCompositeOperation = 'destination-out'; bg.lineWidth = 26 * split; bg.lineCap = 'round'; bg.strokeStyle = '#000';
        for (const e of PACK_EDGES) { bg.beginPath(); bg.moveTo(gx(e[0]), gy(e[1])); bg.lineTo(gx(e[2]), gy(e[3])); bg.stroke(); }
        bg.globalCompositeOperation = 'source-over';
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.45 * k; g.drawImage(blob, 0, 0); g.globalAlpha = 1;
    }
    function dim(time, C) {
      // darken what the narration is not about: everything but the packed district, then the neighbourhood
      const a = ramp(time, K.packIn + 0.3, 0.7) * (1 - ramp(time, K.crackIn, 0.6));
      const b = ramp(time, K.group, 0.7) * (1 - ramp(time, K.lose, 0.6));
      g.fillStyle = P.mid;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const o = Math.max(MAPS.pack(c, r) !== 0 ? 0.34 * a : 0, !inSet(G, c, r) ? 0.28 * b : 0);
        if (o > 0) { g.globalAlpha = o; g.fillRect(gx(c), gy(r), S, S); }
      }
      g.globalAlpha = 1;
    }

    function frame(time) {
      const C = cam(time);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      g.setTransform(C.s, 0, 0, C.s, MC[0] - C.fx * C.s, MC[1] - C.fy * C.s);
      ground();
      for (const o of OUTER) tree(o[0], o[1], o[2], o[3] < 0.4);
      washes(time);
      for (const L of LOTS) house(L);
      for (const L of LOTS) if (L.tree) tree(...L.tree, (L.c + L.r) % 3 === 0);
      dim(time, C);
      neighbourhood(time, C);
      g.setTransform(C.s, 0, 0, C.s, MC[0] - C.fx * C.s, MC[1] - C.fy * C.s);
      for (const L of LOTS) voter(L, time);
      lines(time);
      g.setTransform(1, 0, 0, 1, 0, 0);
      const v = g.createRadialGradient(W * 0.42, H * 0.45, H * 0.35, W * 0.5, H * 0.5, H * 1.05);
      v.addColorStop(0, 'rgba(16,30,39,0)'); v.addColorStop(1, 'rgba(16,30,39,0.42)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
      overlay(time, C);
    }

    // ---- words and numbers ----------------------------------------------------------------------------
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
    const dark = { background: 'rgba(16,30,39,0.9)', color: P.paper, borderRadius: '12px', boxShadow: '0 8px 22px rgba(0,0,0,0.3)' };
    const dot = (c) => `<span style="display:inline-block;width:30px;height:30px;border-radius:50%;background:${c};box-shadow:0 0 0 3px #FFF4D8 inset;margin:0 12px 0 0;vertical-align:-2px"></span>`;
    const num = (v, c) => `<b style="color:${c}">${v}</b>`;
    const [sy, sr] = seats('pack');
    const score = box({ ...dark, right: '96px', top: '64px', padding: '20px 30px', font: '500 50px var(--font-text)', lineHeight: 1.35 });
    score.innerHTML = `<div>Votes ${dot(P.ochre)}${num(25, P.ochre)} &nbsp;${dot(P.terra)}${num(25, P.terraLt)}</div><div>Seats ${dot(P.ochre)}${num(sy, P.ochre)} &nbsp;${dot(P.terra)}${num(sr, P.terraLt)}</div>`;
    const label = (s, a, b) => ({ a, b, e: Object.assign(box({ left: '96px', top: '76px', font: '600 72px var(--font-display)', color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.7)' }), { textContent: s }) });
    const labels = [label('Packing', K.packIn, K.crackIn), label('Cracking', K.crackIn, K.both), label('Packing + cracking', K.both, END + 1)];
    const tag = (html, css = {}) => { const e = box({ ...dark, borderRadius: '40px', padding: '8px 22px', font: '600 44px var(--font-text)', left: 0, top: 0, ...css }); e.innerHTML = html; return e; };
    // packing: the score inside the district, then what the extra votes bought
    const t010 = tag(`${num(0, P.ochre)}<span style="opacity:.7">–</span>${num(10, P.terraLt)}`, { font: '600 52px var(--font-data)' });
    const tNeed = tag(`${num(6, P.terraLt)} votes win it`);
    const tExtra = tag(`${num('+4', P.terraLt)} extra votes · no extra seat`);
    // cracking
    const tGroup = tag(`${num(7, P.terraLt)} Red neighbours`);
    const tPieces = Object.entries(pieces).map(([d, cells]) => ({ d: +d, cells, e: tag(`${num(cells.length, P.terraLt)}<span style="opacity:.75"> of 6</span>`) }));
    const tLose = tag(`${num(15, P.terraLt)} Red votes · ${num(0, P.terraLt)} seats`);
    // both
    const tPacked = tag('PACKED', { font: '700 44px var(--font-text)', letterSpacing: '0.06em' });
    const tCracked = [1, 2, 3, 4].map(() => tag('CRACKED', { font: '700 44px var(--font-text)', letterSpacing: '0.06em', padding: '6px 18px' }));
    const crackAnchor = { 1: [5, 4.5], 2: [7.5, 0.5], 3: [2.5, 1.5], 4: [1.5, 3.5] };
    // the result: votes and seats for Yellow
    const res = box({ ...dark, left: '1480px', top: '330px', padding: '20px 26px', font: '500 44px var(--font-text)', width: '344px', boxSizing: 'border-box' });
    res.innerHTML = `<div>${dot(P.ochre)}Yellow</div>
      <div style="margin-top:10px">Votes <b style="color:${P.ochre}">50%</b></div><div class="b" style="height:18px;background:rgba(232,223,204,0.18);border-radius:9px"><div style="width:50%;height:100%;background:${P.ochre};border-radius:9px"></div></div>
      <div style="margin-top:10px">Seats <b style="color:${P.ochre}">80%</b></div><div style="height:18px;background:rgba(232,223,204,0.18);border-radius:9px"><div class="sb" style="width:0%;height:100%;background:${P.ochre};border-radius:9px"></div></div>`;
    must(sy / 5 === 0.8, 'Yellow: 4 of 5 seats = 80%');
    const seatBar = res.querySelector('.sb');

    function place(e, C, x, y, o, pop = 0) {
      const [sx, s2] = toScreen(C, x, y);
      e.style.opacity = clamp(o).toFixed(3);
      e.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${s2.toFixed(1)}px) scale(${(1 + 0.06 * pop).toFixed(3)})`;
    }
    function overlay(time, C) {
      score.style.opacity = '1';
      for (const L of labels) { const o = ramp(time, L.a, 0.4, out) * (1 - ramp(time, L.b - 0.3, 0.3)); L.e.style.opacity = o.toFixed(3); }
      const offP = 1 - ramp(time, K.crackIn, 0.4);
      place(t010, C, gx(8.5), gy(2.5), ramp(time, K.huge, 0.35, out) * offP, settle(time - K.huge - 0.35));
      place(tNeed, C, gx(8.5), gy(0.0) - 46, ramp(time, K.need + 0.4, 0.35, out) * (1 - ramp(time, K.extra, 0.3)));
      place(tExtra, C, gx(7.2), gy(5) + 52, ramp(time, K.extra + 0.6, 0.35, out) * offP, settle(time - K.extra - 0.95));
      const offC = 1 - ramp(time, K.both, 0.4);
      place(tGroup, C, gx(4.6), gy(1.0) - 4, ramp(time, K.group + 0.5, 0.35, out) * (1 - ramp(time, K.cut + 0.2, 0.3)));
      tPieces.forEach((p, i) => {
        const cx = p.cells.reduce((a, [c]) => a + c + 0.5, 0) / p.cells.length, cy = p.cells.reduce((a, [, r]) => a + r + 0.5, 0) / p.cells.length;
        const at = K.tooFew + i * 0.3;
        place(p.e, C, gx(cx), gy(cy) - 52, ramp(time, at, 0.35, out) * (1 - ramp(time, K.lose, 0.3)), settle(time - at - 0.35));
      });
      place(tLose, C, gx(5), gy(5) + 52, ramp(time, K.lose + 0.4, 0.35, out) * offC, settle(time - K.lose - 0.75));
      place(tPacked, C, gx(8.5), gy(2.5), ramp(time, K.tags, 0.35, out), settle(time - K.tags - 0.35));
      tCracked.forEach((e, i) => { const at = K.tags + 0.8 + i * 0.2; place(e, C, gx(crackAnchor[i + 1][0]), gy(crackAnchor[i + 1][1]), ramp(time, at, 0.35, out), settle(time - at - 0.35)); });
      const ro = ramp(time, K.result, 0.5, out); res.style.opacity = ro.toFixed(3); res.style.transform = `translateX(${((1 - ro) * 24).toFixed(1)}px)`;
      seatBar.style.width = (80 * ramp(time, K.result + 0.6, 1.2)).toFixed(1) + '%';
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();
