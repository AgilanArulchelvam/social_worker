// Core map test (script v1, Scene 3, p21-p37): the central asset of the episode. One invented town of
// 50 voters seen from above, 25 Yellow and 25 Red. The voters never move and never change colour;
// only the district lines change: rows (Yellow 3-2), pairs of columns (Red 3-2), then a packed map
// (Yellow 4-1). Lines run along the streets. An illustrated aerial view (sun shadows, roofs, trees)
// drawn on a 2D canvas; everything is a pure function of the scene's time. Counts asserted in code.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B' };
  const must = (ok, msg) => { if (!ok) throw new Error('youtube-coremap: ' + msg); };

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

  SW.SCENES.core = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');

    // ---- the beats (scene time) ------------------------------------------------------------------
    const K = {
      paint: T(23),                         // shirts take their colours, west to east
      rowsDraw: T(24), rowsWin: T(24) + 1.5,
      rowsOff: T(25), pins: T(25) + 0.7, colsDraw: T(25) + 1.9, colsWin: T(26),
      hist: T(27), colsOff: T(28),
      packLoop: T(29) + 0.2, packWin: T(30),
      restDraw: T(31) + 0.2, restCounts: T(32), restWin: T(33), seats3: T(34),
      votesPulse: T(35), voterPulse: T(36), cycle: T(37),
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

    // the camera: a slow drift, a push toward the packed district, then back
    const PK = T3.pack[0].cells.reduce((a, [c, r]) => [a[0] + gx(c + 0.5) / 10, a[1] + gy(r + 0.5) / 10], [0, 0]);
    const MC = [X0 + MW / 2, Y0 + MH / 2];
    function cam(time) {
      const drift = ramp(time, 0, t.end - t.start + 1.5, (x) => x);
      const push = ramp(time, K.packLoop - 0.4, 1.6) * (1 - ramp(time, K.restDraw - 0.3, 1.4));
      const s = 1.0 + 0.02 * drift + 0.025 * push;
      const fx = lerp(MC[0], PK[0], 0.08 * push), fy = lerp(MC[1], PK[1], 0.05 * push);
      return { s, fx, fy };
    }
    const toScreen = (C, x, y) => [(x - C.fx) * C.s + W / 2 + (MC[0] - W / 2), (y - C.fy) * C.s + H / 2 + (MC[1] - H / 2)];

    // ---- what each map shows at a given time -------------------------------------------------------
    // a line set: a list of polylines (grid units) with a reveal 0..1 and an opacity
    const rowsLines = [1, 2, 3, 4].map((r) => [[0, r], [COLS, r]]);
    const colsLines = [2, 4, 6, 8].map((c) => [[c, 0], [c, ROWS]]);
    const packLoop = loop(edges('pack', 0));
    const restEdges = edges('pack').filter((e) => !edges('pack', 0).some((f) => f.join() === e.join()));
    const lineState = (time) => {
      const L = [];
      // during the final cycle the three maps flick past: rows, columns, packed
      const cyc = time >= K.cycle ? Math.floor((time - K.cycle) / 0.75) : -1;
      const rowsA = cyc >= 0 ? (cyc === 0 ? 1 : 0) : (1 - ramp(time, K.rowsOff, 0.6));
      if (rowsA > 0) rowsLines.forEach((pl, i) => L.push({ pl, k: cyc >= 0 ? 1 : ramp(time, K.rowsDraw + i * 0.22, 0.9), a: rowsA }));
      const colsA = cyc >= 0 ? (cyc === 1 ? 1 : 0) : ramp(time, K.colsDraw, 0.01) * (1 - ramp(time, K.colsOff, 0.6));
      if (colsA > 0) colsLines.forEach((pl, i) => L.push({ pl, k: cyc >= 0 ? 1 : ramp(time, K.colsDraw + i * 0.22, 0.9), a: colsA }));
      const packA = cyc >= 0 ? (cyc >= 2 ? 1 : 0) : ramp(time, K.packLoop, 0.01);
      if (packA > 0) {
        L.push({ pl: packLoop, k: cyc >= 0 ? 1 : ramp(time, K.packLoop, 1.8), a: packA, bold: true });
        const order = restEdges.slice().sort((a, b) => a[0] + a[1] * 0.3 - (b[0] + b[1] * 0.3));
        order.forEach((e, i) => L.push({ pl: [[e[0], e[1]], [e[2], e[3]]], k: cyc >= 0 ? 1 : ramp(time, K.restDraw + (i / order.length) * 1.6, 0.3), a: packA }));
      }
      return L;
    };
    // winner washes: per map, per district, 0..1
    const wash = (time) => {
      const cyc = time >= K.cycle ? Math.floor((time - K.cycle) / 0.75) : -1;
      const w = [];
      const add = (key, d, k) => { if (k > 0) w.push({ key, d, k }); };
      for (let d = 0; d < 5; d++) {
        add('rows', d, cyc >= 0 ? 0 : ramp(time, K.rowsWin + d * 0.18, 0.5) * (1 - ramp(time, K.rowsOff, 0.6)));
        add('cols', d, cyc >= 0 ? 0 : ramp(time, K.colsWin + d * 0.18, 0.5) * (1 - ramp(time, K.colsOff, 0.6)));
        const pk = d === 0 ? ramp(time, K.packWin, 0.5) : ramp(time, K.restWin + (d - 1) * 0.22, 0.5);
        add('pack', d, cyc >= 0 ? (cyc >= 2 ? 1 : 0) : pk);
      }
      return w;
    };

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
    function voter(L, time) {
      const order = (L.c + L.r * 0.35) / (COLS + 2);
      const k = ramp(time, K.paint + order * 1.6, 0.45, out);
      const shirt = L.v === 'Y' ? P.ochre : P.terra;
      const base = '#A7ADB0';
      const col = k <= 0 ? base : k >= 1 ? shirt : blend(base, shirt, k);
      const x = L.px, y = L.py;
      const pulse = Math.max(ramp(time, K.pins, 0.3, out) * (1 - ramp(time, K.pins + 0.9, 0.5)), ramp(time, K.voterPulse, 0.3, out) * (1 - ramp(time, K.voterPulse + 0.9, 0.5)));
      // a standing figure seen from high up: shadow on the ground, body, head
      if (pulse > 0) { g.strokeStyle = `rgba(255,248,230,${0.9 * pulse})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y - 4, 24 + 6 * pulse, 12 + 3 * pulse, 0, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = 'rgba(16,30,39,0.3)'; g.beginPath(); g.ellipse(x + 12, y + 2, 20, 8, -0.35, 0, Math.PI * 2); g.fill();
      g.fillStyle = col; g.strokeStyle = P.mid; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x - 13, y - 22); g.quadraticCurveTo(x - 13, y - 32, x, y - 32); g.quadraticCurveTo(x + 13, y - 32, x + 13, y - 22); g.lineTo(x + 13, y); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = L.skin; g.beginPath(); g.arc(x, y - 42, 10, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    function blend(a, b, k) {
      const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
      const x = h(a), y = h(b);
      return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join('');
    }
    function washes(time) {
      for (const w of wash(time)) {
        const d = T3[w.key][w.d], col = d.Y > 5 ? P.ochre : P.terra;
        g.fillStyle = col; g.globalAlpha = 0.42 * w.k;
        for (const [c, r] of d.cells) g.fillRect(gx(c), gy(r), S, S);
        g.globalAlpha = 1;
      }
    }
    function lines(time) {
      // the town limit, from the first map on
      const lim = ramp(time, K.rowsDraw - 0.6, 0.6);
      const stroke = (pts, k, a, wid) => {
        if (k <= 0 || a <= 0) return;
        const P2 = pts.map(([c, r]) => [gx(c), gy(r)]);
        let len = 0; const seg = [];
        for (let i = 1; i < P2.length; i++) { const l = Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); seg.push(l); len += l; }
        let left = len * k;
        const path = () => { g.beginPath(); g.moveTo(...P2[0]); let rem = left; for (let i = 1; i < P2.length && rem > 0; i++) { const f = Math.min(1, rem / seg[i - 1]); g.lineTo(lerp(P2[i - 1][0], P2[i][0], f), lerp(P2[i - 1][1], P2[i][1], f)); rem -= seg[i - 1]; } };
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.globalAlpha = a * 0.55; g.strokeStyle = '#FFF8EA'; g.lineWidth = wid + 7; path(); g.stroke();
        g.globalAlpha = a; g.strokeStyle = P.mid; g.lineWidth = wid; path(); g.stroke(); g.globalAlpha = 1;
      };
      if (lim > 0) stroke([[0, 0], [COLS, 0], [COLS, ROWS], [0, ROWS], [0, 0]], lim, 1, 8);
      for (const L of lineState(time)) stroke(L.pl, L.k, L.a, L.bold ? 9 : 8);
    }

    function frame(time) {
      const C = cam(time);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      g.setTransform(C.s, 0, 0, C.s, W / 2 + (MC[0] - W / 2) - C.fx * C.s, H / 2 + (MC[1] - H / 2) - C.fy * C.s);
      ground();
      for (const o of OUTER) tree(o[0], o[1], o[2], o[3] < 0.4);
      washes(time);
      for (const L of LOTS) house(L);
      for (const L of LOTS) if (L.tree) tree(...L.tree, (L.c + L.r) % 3 === 0);
      for (const L of LOTS) voter(L, time);
      lines(time);
      // soft light: warm from the top left, darker edges
      g.setTransform(1, 0, 0, 1, 0, 0);
      const v = g.createRadialGradient(W * 0.42, H * 0.45, H * 0.35, W * 0.5, H * 0.5, H * 1.05);
      v.addColorStop(0, 'rgba(16,30,39,0)'); v.addColorStop(1, 'rgba(16,30,39,0.42)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
      overlay(time, C);
    }

    // ---- words and numbers: few, large ------------------------------------------------------------
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
    const dark = { background: 'rgba(16,30,39,0.88)', color: P.paper, borderRadius: '12px', boxShadow: '0 8px 22px rgba(0,0,0,0.3)' };
    const dot = (c) => `<span style="display:inline-block;width:30px;height:30px;border-radius:50%;background:${c};box-shadow:0 0 0 3px #FFF4D8 inset;margin:0 12px 0 0;vertical-align:-2px"></span>`;
    const num = (v, c) => `<b style="color:${c}">${v}</b>`;
    const labels = [
      [T(22), T(23) - 0.1, 'Five districts · ten voters each'],
      [T(24) - 0.2, T(25), 'Map 1'],
      [T(25) + 0.6, T(28), 'Map 2'],
      [T(28) + 0.3, K.cycle - 0.1, 'Map 3 · drawn to help Yellow'],
      [K.cycle, t.end - t.start + 1.5, 'Only the lines moved'],
    ].map(([a, b, s]) => ({ a, b, e: Object.assign(box({ left: '96px', top: '76px', font: '600 64px var(--font-display)', color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.7)' }), { textContent: s }) }));
    const score = box({ ...dark, right: '96px', top: '64px', padding: '20px 30px', font: '500 50px var(--font-text)', lineHeight: 1.35 });
    const scoreHTML = (sy, sr) => `<div>Votes ${dot(P.ochre)}${num(25, P.ochre)} &nbsp;${dot(P.terra)}${num(25, P.terraLt)}</div>` +
      (sy == null ? '' : `<div>Seats ${dot(P.ochre)}${num(sy, P.ochre)} &nbsp;${dot(P.terra)}${num(sr, P.terraLt)}</div>`);
    const chip = () => { const e = box({ ...dark, borderRadius: '40px', padding: '6px 20px', font: '600 44px var(--font-data)', left: 0, top: 0 }); return e; };
    const chipHTML = (d) => `${num(d.Y, P.ochre)}<span style="opacity:.7">–</span>${num(d.R, P.terraLt)}`;
    const CH = { rows: [], cols: [], pack: [] };
    for (const k of Object.keys(CH)) T3[k].forEach((d) => { const e = chip(); e.innerHTML = chipHTML(d); CH[k].push(e); });
    const hist = [['Map 1', 'rows'], ['Map 2', 'cols'], ['Map 3', 'pack']].map(([name, k], i) => {
      const e = box({ ...dark, left: '1490px', top: `${330 + i * 112}px`, padding: '14px 24px', font: '500 46px var(--font-text)' });
      const [y, r] = seats(k); e.innerHTML = `${name} &nbsp;${num(y, P.ochre)}<span style="opacity:.7">–</span>${num(r, P.terraLt)}`; return e;
    });

    function place(e, x, y, o, pop) {
      e.style.opacity = o.toFixed(3);
      e.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 + 0.06 * pop).toFixed(3)})`;
    }
    function overlay(time, C) {
      for (const L of labels) { const o = ramp(time, L.a, 0.4, out) * (1 - ramp(time, L.b - 0.3, 0.3)); L.e.style.opacity = o.toFixed(3); }
      const vo = ramp(time, K.paint + 1.2, 0.5, out);
      const st = time >= K.seats3 ? seats('pack') : time >= K.colsWin + 0.6 && time < K.colsOff ? seats('cols') : time >= K.rowsWin + 0.6 && time < K.rowsOff ? seats('rows') : null;
      const html = scoreHTML(st && st[0], st && st[1]); if (score.innerHTML !== html) score.innerHTML = html;
      const vp = settle(time - K.votesPulse);
      score.style.opacity = vo.toFixed(3); score.style.transform = `scale(${(1 + 0.05 * vp).toFixed(3)})`; score.style.transformOrigin = 'right top';
      // chips: rows on the right of the town, columns below it, packed districts inside
      CH.rows.forEach((e, d) => { const at = K.rowsWin + d * 0.18, o = ramp(time, at, 0.35, out) * (1 - ramp(time, K.rowsOff, 0.4));
        const [x, y] = toScreen(C, gx(COLS) + 82, gy(d + 0.5)); place(e, x, y, time < K.cycle ? o : 0, settle(time - at - 0.35)); });
      CH.cols.forEach((e, d) => { const at = K.colsWin + d * 0.18, o = ramp(time, at, 0.35, out) * (1 - ramp(time, K.colsOff, 0.4));
        const [x, y] = toScreen(C, gx(2 * d + 1), gy(ROWS) + 56); place(e, x, y, time < K.cycle ? o : 0, settle(time - at - 0.35)); });
      const anchor = [[8.5, 2.5], [5, 4.5], [5.5, 1.5], [2.5, 1.5], [0.5, 2.5]];
      CH.pack.forEach((e, d) => { const at = d === 0 ? K.packWin : K.restCounts + (d - 1) * 0.3, o = ramp(time, at, 0.35, out) * (time >= K.cycle ? 1 - ramp(time, K.cycle, 0.3) : 1);
        const [x, y] = toScreen(C, gx(anchor[d][0]), gy(anchor[d][1])); place(e, x, y, o, settle(time - at - 0.35)); });
      hist.forEach((e, i) => { const at = i < 2 ? K.hist + i * 0.4 : K.seats3 + 0.6; const o = ramp(time, at, 0.4, out) * (i < 2 ? 1 - ramp(time, K.colsOff + 0.4, 0.4) + ramp(time, K.seats3 + 0.3, 0.4, out) : 1);
        e.style.opacity = clamp(o).toFixed(3); e.style.transform = `translateX(${((1 - ramp(time, at, 0.4, out)) * 24).toFixed(1)}px)`; });
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: t.end - t.start + 1.5, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();
