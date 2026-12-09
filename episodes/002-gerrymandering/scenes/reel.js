// Reel Scene 1 (reel script v1, p1-p2): the hook, in portrait. The approved Scene 1 town of the YouTube
// film (youtube-s01.js, same layout, voters and board), framed at 1080 x 1920: street level as the shirts
// take Yellow and Red (25 and 25), then the rising aerial where the board flips to 4 seats to 1, and
// "Cheated at the count?" is struck out. Counts asserted in code.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B' };
  const must = (ok, msg) => { if (!ok) throw new Error('scene s01_hook: ' + msg); };

  const COLS = 10, ROWS = 5;
  const GRID = ['RYYYYRRRYY', 'YYYYRYYRRR', 'YRYRRRYRRR', 'YRRYYRRRRR', 'YYRYYRYYYR'];   // as approved (youtube-coremap.js)
  const vote = (c, r) => GRID[r][c];
  const PACK = [
    [[7, 1], [7, 2], [7, 3], [8, 1], [8, 2], [8, 3], [9, 1], [9, 2], [9, 3], [9, 4]],
    [[3, 3], [3, 4], [4, 3], [4, 4], [5, 3], [5, 4], [6, 3], [6, 4], [7, 4], [8, 4]],
    [[4, 0], [5, 0], [5, 1], [5, 2], [6, 0], [6, 1], [6, 2], [7, 0], [8, 0], [9, 0]],
    [[1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [3, 2], [4, 1], [4, 2]],
    [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [1, 3], [1, 4], [2, 3], [2, 4]],
  ];
  const packOf = {}; PACK.forEach((cells, d) => cells.forEach(([c, r]) => { packOf[c + ',' + r] = d; }));
  const dOf = (c, r) => packOf[c + "," + r];
  must(GRID.join('').split('').filter((v) => v === 'Y').length === 25, '25 Yellow, 25 Red');
  const won = PACK.map((cells) => cells.filter(([c, r]) => vote(c, r) === 'Y').length);
  must(won.join() === '0,7,6,6,6', 'the packed map: Yellow 4, Red 1');

  // ---- maths -----------------------------------------------------------------------------------------
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const io = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const out = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const ramp = (t, a, d, e = io) => e((t - a) / d);
  const lerp = (a, b, k) => a + (b - a) * k;
  const settle = (s) => (s <= 0 ? 0 : Math.exp(-6 * s) * Math.cos(2 * Math.PI * 2.4 * s));
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => lerp(v, y[i], clamp(k)))); };
  function spline(keys) {   // cubic Hermite through keyed values (Catmull-Rom tangents): no stop at a key
    const n = keys.length;
    // monotone tangents (harmonic mean, zero at a turn): the path never overshoots a key
    const tan = keys.map((k, i) => (i === 0 || i === n - 1 ? k[1].map(() => 0) : k[1].map((x, j) => {
      const d0 = (x - keys[i - 1][1][j]) / (k[0] - keys[i - 1][0]), d1 = (keys[i + 1][1][j] - x) / (keys[i + 1][0] - k[0]);
      return d0 * d1 <= 0 ? 0 : 2 / (1 / d0 + 1 / d1);
    })));
    return (t) => {
      if (t <= keys[0][0]) return keys[0][1].slice();
      if (t >= keys[n - 1][0]) return keys[n - 1][1].slice();
      let i = 1; while (keys[i][0] < t) i++;
      const [t0, a] = keys[i - 1], [t1, b] = keys[i], h = t1 - t0, s = (t - t0) / h;
      const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
      return a.map((x, j) => h00 * x + h10 * h * tan[i - 1][j] + h01 * b[j] + h11 * h * tan[i][j]);
    };
  }


  SW.SCENES.s01_hook = function (tl, ctx, layer, t) {
    const W = 1080, H = 1920;
    const T = (n) => t.p(n) - t.start;
    const END = t.end - t.start + 1.5;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = {
      paint: Math.max(0.3, T(1) - 0.3),   // shirts take their colours, near to far
      cut: T(2) - 0.35,                   // cut to the aerial; the board flips
      flip: T(2) + 0.9,
      q1: T(2) + 1.6, q2: 1e9, no: 1e9,
      lines: 1e9, title: 1e9,             // no lines and no title in the reel's hook
    };

    // ---- the world (metres; x east, y up, z south) ---------------------------------------------------
    const BL = 32, ST = 12;
    const X = (c) => c * (BL + ST), Z = (r) => r * (BL + ST);
    const TW = X(9) + BL, TD = Z(4) + BL, CX = TW / 2, CZ = TD / 2;
    const SX = X(5) - ST / 2;                                            // the central north-south street
    const SQ = [CX - 70, TD + ST, CX + 70, TD + 90];                     // the town square, south of the town
    const SUN = norm([-0.62, 0.5, 0.42]);
    const HAZE = '#EAD9B8';
    const q = SW.rng(SW.seed('s01-town'));
    const WALLS = ['#F3EBDC', '#E6ECEA', '#DCE7EE', '#E9E2F0', '#DDEBDD', '#F0E6D8'];
    const ROOFS = ['#4E6A86', '#3F6B6A', '#5B5F6E', '#6B5B53', '#476E8F', '#556B55'];
    const SKIN = ['#8A5A3C', '#C68B63', '#E1B48F', '#6B4430', '#B57A55', '#D9A27C'], HAIR = ['#2A211C', '#4A3326', '#191512', '#6B4A2F', '#3A3A3A'];
    const LOTS = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const w = 15 + q() * 6, d = 10 + q() * 3, h = 6 + q() * 3.5, x0 = X(c) + 3 + q() * (BL - w - 6), z0 = Z(r) + 3 + q() * 3;
      const px = c === 4 ? X(c) + BL - 3 : c === 5 ? X(c) + 3 : X(c) + BL / 2 + (q() - 0.5) * 8;
      LOTS.push({ c, r, v: vote(c, r), wall: WALLS[(q() * WALLS.length) | 0], roof: ROOFS[(q() * ROOFS.length) | 0],
        box: [x0, x0 + w, z0, z0 + d, h, 3 + q() * 2], tree: q() < 0.6 ? [X(c) + (q() < 0.5 ? 5 : BL - 5), Z(r) + 6 + q() * 4, 4 + q() * 2] : null,
        person: [px, Z(r) + BL - 6 + (q() - 0.5) * 3], skin: SKIN[(q() * 6) | 0], hair: HAIR[(q() * 5) | 0], ph: q() * 6, long: q() < 0.4 });
    }
    const TREES = [];
    for (let i = 0; i < 420; i++) {
      const x = -900 + q() * (TW + 1800), z = -1300 + q() * (TD + 1700);
      if (x > -40 && x < TW + 40 && z > -40 && z < TD + 130) continue;
      TREES.push([x, z, 5 + q() * 4]);
    }
    const FIELDS = [];
    for (let i = 0; i < 70; i++) { const x = -1000 + q() * (TW + 2000), z = -1600 + q() * (TD + 1900), w = 80 + q() * 160, d = 60 + q() * 120;
      if (x + w > -60 && x < TW + 60 && z + d > -60 && z < TD + 150) continue;
      FIELDS.push([x, z, w, d, ['#A9C77E', '#9CBB6E', '#C8CF86', '#B4C97A', '#D8C98A'][(q() * 5) | 0]]); }
    const HILLS = [];
    for (let L = 0; L < 3; L++) { const pts = [], zf = -2600 - L * 900, step = 260; for (let x = -4000; x <= TW + 4000; x += step) pts.push([x, 60 + 140 * Math.abs(Math.sin(x / (900 + L * 300) + L)) + 60 * q() + L * 60, zf]); HILLS.push(pts); }
    const CLOUDS = []; for (let i = 0; i < 9; i++) CLOUDS.push([q(), 0.15 + q() * 0.5, 0.6 + q() * 0.8]);
    // the polling station and the results board in the square
    const POLL = { box: [CX - 62, CX - 30, SQ[1] + 8, SQ[1] + 28, 9, 4], wall: '#EFE6D2', roof: '#6B5B53', c: -1, r: -1 };
    const BOARD = { x0: CX + 24, x1: CX + 58, z: SQ[1] + 56, y0: 4, y1: 20 };   // south of where shot 1 starts

    // ---- the cameras: shot 1 at eye level up the street; shot 2 a rising aerial -------------------------
    const shot1 = spline([
      [0, [SX + 3.6, 1.6, TD + 4, SX + 1.0, 20, Z(1)]],
      [K.cut, [SX + 3.6, 1.7, Z(3) + 10, SX + 1.0, 20, Z(0) - 20]],
    ]);
    const shot2 = spline([
      [K.cut, [CX + 70, 58, TD + 190, CX + 34, -4, TD + 46]],
      [END, [CX + 62, 70, TD + 198, CX + 34, -6, TD + 44]],
    ]);
    const cam = (time) => (time < K.cut ? shot1(time) : shot2(time));
    const FOV = 38 * Math.PI / 180, F = (H / 2) / Math.tan(FOV / 2), NEAR = 1.0;
    let C = null;   // this frame's camera
    function setCam(time) {
      const v = cam(time), p = [v[0], v[1], v[2]], f = norm(sub([v[3], v[4], v[5]], p));
      const r = norm([-f[2], 0, f[0]]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      C = { p, f, r, u };
    }
    const toCam = (w) => { const d = sub(w, C.p); return [dot(d, C.r), dot(d, C.u), dot(d, C.f)]; };
    const proj = (c) => [W / 2 + (c[0] / c[2]) * F, H / 2 - (c[1] / c[2]) * F];
    function clipNear(poly) {   // Sutherland-Hodgman against z >= NEAR, camera space
      const outP = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], ina = a[2] >= NEAR, inb = b[2] >= NEAR;
        if (ina) outP.push(a);
        if (ina !== inb) { const k = (NEAR - a[2]) / (b[2] - a[2]); outP.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k), NEAR]); }
      }
      return outP;
    }
    function clipScreen(pts) {   // keep coordinates sane: the canvas mishandles points far off screen
      const M = 1500, edges = [[0, -M, 1], [0, W + M, -1], [1, -M, 1], [1, H + M, -1]];
      for (const [ax, v, sg] of edges) {
        const o = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length], ia = (a[ax] - v) * sg >= 0, ib = (b[ax] - v) * sg >= 0;
          if (ia) o.push(a);
          if (ia !== ib) { const k = (v - a[ax]) / (b[ax] - a[ax]); o.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]); }
        }
        pts = o; if (pts.length < 3) return pts;
      }
      return pts;
    }
    function poly(ws, fill, stroke, lw) {   // world polygon → screen, clipped; returns false if hidden
      const pts = clipScreen(clipNear(ws.map(toCam)).map(proj)); if (pts.length < 3) return false;
      g.beginPath(); pts.forEach((s, i) => (i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]))); g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1.2; g.lineJoin = 'round'; g.stroke(); }
      return true;
    }
    const dist = (w) => Math.hypot(w[0] - C.p[0], w[1] - C.p[1], w[2] - C.p[2]);
    const fog = (col, w) => mix(col, HAZE, clamp((dist(w) - 500) / 2600) * 0.6);
    const shade = (col, n, w, dark = 0) => {   // flat illustrated shading: lit side warm, shadow side cool
      const lam = Math.max(0, dot(n, SUN)), lit = mix(col, '#FFF1D6', 0.18 * lam), sh = mix(col, '#40506A', 0.42);
      return mix(fog(mix(sh, lit, 0.25 + 0.75 * lam), w), P.mid, dark);
    };
    // ---- a person, drawn standing at a screen point, `h` px tall (no face, ARCHITECTURE §7a) ---------------
    function person(x, y, h, o) {
      const { coat, skin, hair, sway = 0, dark = 0, long = false } = o, u = h / 100;
      g.save(); g.translate(x, y); g.rotate(sway * 0.035);
      g.lineCap = 'round'; g.strokeStyle = mix('#2E3640', P.mid, dark); g.lineWidth = 9 * u;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5 * u, -44 * u); g.lineTo(s * 6 * u, -2 * u); g.stroke(); }
      const cg = g.createLinearGradient(-16 * u, 0, 16 * u, 0);
      cg.addColorStop(0, mix(mix(coat, '#FFF4DC', 0.2), P.mid, dark)); cg.addColorStop(1, mix(mix(coat, '#3A2A2A', 0.25), P.mid, dark));
      g.fillStyle = cg; g.beginPath(); g.moveTo(-15 * u, -76 * u); g.quadraticCurveTo(0, -82 * u, 15 * u, -76 * u);
      g.lineTo(17 * u, (long ? -30 : -40) * u); g.lineTo(-17 * u, (long ? -30 : -40) * u); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,20,30,0.55)'; g.lineWidth = Math.max(0.8, 1.6 * u); g.stroke();
      g.strokeStyle = mix(mix(coat, '#2A1F1F', 0.2), P.mid, dark); g.lineWidth = 7.5 * u;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 14 * u, -72 * u); g.lineTo(s * 17 * u, -44 * u); g.stroke(); }
      g.fillStyle = mix(skin, P.mid, dark); g.beginPath(); g.ellipse(0, -90 * u, 9.5 * u, 10.5 * u, 0, 0, 7); g.fill();
      g.fillStyle = mix(hair, P.mid, dark); g.beginPath(); g.ellipse(0, -95 * u, 10 * u, 6.5 * u, 0, Math.PI, 2 * Math.PI); g.fill();
      g.restore();
    }
    function drawSky(time) {
      const hz = toCam([C.p[0] + C.f[0] * 1e6, C.p[1], C.p[2] + C.f[2] * 1e6]);
      const hy = hz[2] > 0 ? proj(hz)[1] : -1e4;      // the horizon's height on screen
      const sky = g.createLinearGradient(0, Math.min(hy - 900, -200), 0, hy);
      sky.addColorStop(0, '#4F86BD'); sky.addColorStop(0.55, '#9CC0D9'); sky.addColorStop(0.85, '#F2D8AE'); sky.addColorStop(1, '#F7C98A');
      g.fillStyle = sky; g.fillRect(0, 0, W, Math.max(0, hy + 4));
      const sunX = W * 0.12 - (C.f[0] * 900), sunY = hy - 120;   // the sun low in the west
      const sg = g.createRadialGradient(sunX, sunY, 10, sunX, sunY, 620); sg.addColorStop(0, 'rgba(255,240,200,0.95)'); sg.addColorStop(0.15, 'rgba(255,226,170,0.55)'); sg.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = sg; g.fillRect(0, 0, W, Math.max(0, hy + 40));
      // clouds: soft painted puffs that drift
      for (const [cx, cy, s] of CLOUDS) {
        const x = ((cx * 2600 + time * 14 - C.f[0] * 600) % 2600) - 340, y = hy - 120 - cy * 640, r = 70 * s;
        if (y > hy - 30) continue;
        g.fillStyle = 'rgba(255,248,236,0.78)';
        for (const [dx, dy, rr] of [[0, 0, 1], [r * 0.9, 8, 0.8], [-r * 0.9, 10, 0.75], [r * 0.4, -r * 0.35, 0.7]]) { g.beginPath(); g.ellipse(x + dx, y + dy, r * rr * 1.5, r * rr * 0.7, 0, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(214,190,170,0.35)'; g.beginPath(); g.ellipse(x, y + r * 0.45, r * 2.2, r * 0.22, 0, 0, 7); g.fill();
      }
      return hy;
    }

    const focusDim = () => 0;
    function drawGround(time) {
      for (let gx0 = -3600; gx0 < 3600 + TW; gx0 += 400) for (let gz0 = -3600; gz0 < 1200 + TD; gz0 += 400) poly([[gx0, 0, gz0], [gx0 + 401, 0, gz0], [gx0 + 401, 0, gz0 + 401], [gx0, 0, gz0 + 401]], fog('#9EC072', [gx0 + 200, 0, gz0 + 200]));
      HILLS.forEach((pts, L) => { const col = ['#8FA9A6', '#9BB4A8', '#A9BFA4'][2 - L]; poly([...pts, [pts[pts.length - 1][0], -5, pts[0][2]], [pts[0][0], -5, pts[0][2]]], mix(col, HAZE, 0.45 - L * 0.1)); });
      for (const [x, z, w, d, col] of FIELDS) poly([[x, 0, z], [x + w, 0, z], [x + w, 0, z + d], [x, 0, z + d]], fog(col, [x, 0, z]));
      // the streets, the road south out of the square, the square's paving
      poly([[-ST, 0, -ST], [TW + ST, 0, -ST], [TW + ST, 0, TD + ST], [-ST, 0, TD + ST]], fog('#8E8A86', [CX, 0, CZ]));
      poly([[SX - 6, 0, SQ[3]], [SX + 6, 0, SQ[3]], [SX + 6, 0, TD + 900], [SX - 6, 0, TD + 900]], fog('#8E8A86', [SX, 0, TD + 300]));
      poly([[SQ[0], 0.01, SQ[1]], [SQ[2], 0.01, SQ[1]], [SQ[2], 0.01, SQ[3]], [SQ[0], 0.01, SQ[3]]], fog('#CDBFA6', [CX, 0, SQ[1]]));
      for (let i = 1; i < 7; i++) { const x = SQ[0] + i * 20; poly([[x - 0.2, 0.02, SQ[1]], [x + 0.2, 0.02, SQ[1]], [x + 0.2, 0.02, SQ[3]], [x - 0.2, 0.02, SQ[3]]], 'rgba(120,100,80,0.25)'); }
      for (let c = 0; c < COLS; c++) for (const xx of [X(c) - 1.6, X(c) + BL]) poly([[xx, 0.01, -ST], [xx + 1.6, 0.01, -ST], [xx + 1.6, 0.01, TD + ST], [xx, 0.01, TD + ST]], fog('#CFC6B6', [xx, 0, CZ]));
    }
    // the packed map's boundaries, on the streets (grid units -> metres)
    const gxw = (c) => (c <= 0 ? -ST / 2 : c >= COLS ? TW + ST / 2 : X(c) - ST / 2), gzw = (r) => (r <= 0 ? -ST / 2 : r >= ROWS ? TD + ST / 2 : Z(r) - ST / 2);
    const EDGES = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (c + 1 < COLS && dOf(c + 1, r) !== dOf(c, r)) EDGES.push([c + 1, r, c + 1, r + 1]);
      if (r + 1 < ROWS && dOf(c, r + 1) !== dOf(c, r)) EDGES.push([c, r + 1, c + 1, r + 1]);
    }
    EDGES.push([0, 0, COLS, 0], [0, ROWS, COLS, ROWS], [0, 0, 0, ROWS], [COLS, 0, COLS, ROWS]);
    function lineSeg(e, k) {
      const xa = gxw(e[0]), za = gzw(e[1]), xb = lerp(xa, gxw(e[2]), k), zb = lerp(za, gzw(e[3]), k);
      const hz = e[1] === e[3], w1 = 2.2, w2 = 1.2;
      const band = (w) => (hz ? [[xa, 0.06, za - w], [xb, 0.06, zb - w], [xb, 0.06, zb + w], [xa, 0.06, za + w]] : [[xa - w, 0.06, za], [xb - w, 0.06, zb], [xb + w, 0.06, zb], [xa + w, 0.06, za]]);
      poly(band(w1), 'rgba(16,30,39,0.8)'); poly(band(w2).map((p) => [p[0], 0.07, p[2]]), '#FFF6DA');
    }
    function washes(time) {
      const k = ramp(time, K.lines + 1.4, 1.0);
      if (k <= 0) return;
      PACK.forEach((cells, d) => { const col = won[d] > 5 ? '#EBCB6A' : '#E39A7E';
        for (const [c, r] of cells) poly([[X(c), 0.05, Z(r)], [X(c) + BL, 0.05, Z(r)], [X(c) + BL, 0.05, Z(r) + BL], [X(c), 0.05, Z(r) + BL]], `rgba(${hex(col).join(',')},${(0.55 * k).toFixed(3)})`); });
    }
    function house(L, time) {
      const [x0, x1, z0, z1, h, rh] = L.box, zm = (z0 + z1) / 2, top = h + rh, dark = focusDim(L.r, time);
      const ink = mix('#2E2A30', P.mid, dark), lw = 1.3;
      const faces = [
        { n: [0, 0, 1], p: [[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], col: L.wall, front: true },
        { n: [0, 0, -1], p: [[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]], col: L.wall },
        { n: [-1, 0, 0], p: [[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, top, zm], [x0, h, z0]], col: L.wall, side: true },
        { n: [1, 0, 0], p: [[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, top, zm], [x1, h, z1]], col: L.wall, side: true },
      ];
      const dz = (z1 - z0) / 2, rn = norm([0, dz, rh]), rb = norm([0, dz, -rh]);
      const roofs = [{ n: rn, p: [[x0 - 0.6, h - 0.3, z1 + 0.6], [x1 + 0.6, h - 0.3, z1 + 0.6], [x1 + 0.6, top, zm], [x0 - 0.6, top, zm]] },
        { n: rb, p: [[x1 + 0.6, h - 0.3, z0 - 0.6], [x0 - 0.6, h - 0.3, z0 - 0.6], [x0 - 0.6, top, zm], [x1 + 0.6, top, zm]] }];
      const vis = (f) => { const c = f.p.reduce((a, p) => [a[0] + p[0] / f.p.length, a[1] + p[1] / f.p.length, a[2] + p[2] / f.p.length], [0, 0, 0]); return dot(f.n, sub(C.p, c)) > 0 ? c : null; };
      for (const f of faces) {
        const c = vis(f); if (!c) continue;
        poly(f.p, shade(f.col, f.n, c, dark), ink, lw);
        if (f.front) {   // windows and a door on the front
          const w = x1 - x0, win = (xa) => poly([[xa, h * 0.45, z1 + 0.02], [xa + w * 0.18, h * 0.45, z1 + 0.02], [xa + w * 0.18, h * 0.8, z1 + 0.02], [xa, h * 0.8, z1 + 0.02]], mix(fog('#F4C96B', c), P.mid, dark), ink, 1);
          win(x0 + w * 0.12); win(x0 + w * 0.7);
          poly([[x0 + w * 0.42, 0, z1 + 0.02], [x0 + w * 0.56, 0, z1 + 0.02], [x0 + w * 0.56, h * 0.62, z1 + 0.02], [x0 + w * 0.42, h * 0.62, z1 + 0.02]], mix(fog('#5A4636', c), P.mid, dark), ink, 1);
        }
        if (f.side) { const xs = f.n[0] < 0 ? x0 - 0.02 : x1 + 0.02, d = z1 - z0;
          poly([[xs, h * 0.45, z0 + d * 0.35], [xs, h * 0.45, z0 + d * 0.65], [xs, h * 0.8, z0 + d * 0.65], [xs, h * 0.8, z0 + d * 0.35]], mix(fog('#E9B95E', c), P.mid, dark), ink, 1); }
      }
      for (const f of roofs) { const c = vis(f); if (c) poly(f.p, shade(L.roof, f.n, c, dark), ink, lw); }
    }
    function tree([x, z, s], dark) {
      const base = toCam([x, 0, z]), topc = toCam([x, s * 2.2, z]); if (base[2] < NEAR) return;
      const b = proj(base), tp = proj(topc), r = (s / base[2]) * F;
      g.fillStyle = mix(fog('#5B4636', [x, 0, z]), P.mid, dark); g.fillRect(b[0] - r * 0.12, tp[1], r * 0.24, b[1] - tp[1]);
      g.fillStyle = mix(fog('#3F7A4A', [x, 0, z]), P.mid, dark); g.beginPath(); g.arc(tp[0], tp[1], r, 0, 7); g.fill();
      g.fillStyle = mix(fog('#6FA35A', [x, 0, z]), P.mid, dark); g.beginPath(); g.arc(tp[0] - r * 0.3, tp[1] - r * 0.3, r * 0.6, 0, 7); g.fill();
    }
    function curtain(xa, xb, z, hgt, a) {
      const p0 = toCam([xa, 0, z]), p1 = toCam([xb, 0, z]); if (p0[2] < NEAR || p1[2] < NEAR) return;
      const b0 = proj(p0), b1 = proj(p1), t0 = proj(toCam([xa, hgt, z])), t1 = proj(toCam([xb, hgt, z]));
      const gr = g.createLinearGradient(0, (b0[1] + b1[1]) / 2, 0, (t0[1] + t1[1]) / 2);
      gr.addColorStop(0, `rgba(255,250,232,${0.75 * a})`); gr.addColorStop(1, 'rgba(255,250,232,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(...b0); g.lineTo(...b1); g.lineTo(...t1); g.lineTo(...t0); g.closePath(); g.fill();
    }

    function voter(L, time) {
      const [x, z] = L.person, c = toCam([x, 0, z]); if (c[2] < NEAR) return;
      const s = proj(c), hm = lerp(1.75, 6.5, clamp((C.p[1] - 2) / 120));
      const hpx = (hm / c[2]) * F; if (hpx < 3) return;
      // shirts take their colours as the camera passes: nearest first
      const order = clamp((TD + 10 - z) / (TD + 10));
      const k = ramp(time, K.paint + order * 2.2, 0.5, out);
      const coat = mix('#A7ADB0', L.v === 'Y' ? P.ochre : P.terra, time >= K.cut ? 1 : k);
      g.fillStyle = 'rgba(40,46,80,0.25)'; g.beginPath(); g.ellipse(s[0] + hpx * 0.12, s[1], hpx * 0.2, hpx * 0.05, 0, 0, 7); g.fill();
      person(s[0], s[1], hpx, { coat, skin: L.skin, hair: L.hair, sway: Math.sin(time * 1.2 + L.ph), long: L.long });
    }
    function board(time) {
      // the results board on two posts in the square, facing south
      const { x0, x1, z, y0, y1 } = BOARD;
      poly([[x0 + 2, 0, z], [x0 + 3, 0, z], [x0 + 3, y0, z], [x0 + 2, y0, z]], fog('#4A4038', [x0, 0, z]));
      poly([[x1 - 3, 0, z], [x1 - 2, 0, z], [x1 - 2, y0, z], [x1 - 3, y0, z]], fog('#4A4038', [x1, 0, z]));
      poly([[x0 - 0.8, y0 - 0.8, z + 0.05], [x1 + 0.8, y0 - 0.8, z + 0.05], [x1 + 0.8, y1 + 0.8, z + 0.05], [x0 - 0.8, y1 + 0.8, z + 0.05]], fog('#E8DFCC', [x0, y0, z]));
      poly([[x0, y0, z + 0.1], [x1, y0, z + 0.1], [x1, y1, z + 0.1], [x0, y1, z + 0.1]], fog('#16262F', [x0, y0, z]));
    }

    const grain = document.createElement('canvas'); grain.width = W + 128; grain.height = H + 128;
    { const gg = grain.getContext('2d'), im = gg.createImageData(grain.width, grain.height), rq = SW.rng(SW.seed('grain'));
      for (let i = 0; i < im.data.length; i += 4) { const v = (rq() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gg.putImageData(im, 0, 0); }
    function frame(time) {
      setCam(time);
      g.clearRect(0, 0, W, H);
      drawSky(time);
      drawGround(time);
      for (const L of LOTS) {
        const x0 = X(L.c), z0 = Z(L.r);
        poly([[x0, 0.03, z0], [x0 + BL, 0.03, z0], [x0 + BL, 0.03, z0 + BL], [x0, 0.03, z0 + BL]], fog((L.c + L.r) % 2 ? '#A6CB7C' : '#9CC46E', [x0, 0, z0]));
        poly([[x0 + 2, 0.04, z0 + BL - 4], [x0 + BL - 2, 0.04, z0 + BL - 4], [x0 + BL - 2, 0.04, z0 + BL - 2.5], [x0 + 2, 0.04, z0 + BL - 2.5]], fog('#E9E1CF', [x0, 0, z0]));
      }
      washes(time);
      for (const L of LOTS.concat([POLL])) {
        const [x0, x1, z0, z1, h, rh] = L.box, zm = (z0 + z1) / 2, k = -1 / SUN[1];
        const pts = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]];
        for (const p of [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [x0, h + rh, zm], [x1, h + rh, zm]]) pts.push([p[0] + SUN[0] * p[1] * k, 0, p[2] + SUN[2] * p[1] * k]);
        pts.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
        const cr = (o, a, b) => (a[0] - o[0]) * (b[2] - o[2]) - (a[2] - o[2]) * (b[0] - o[0]), lo = [], hi = [];
        for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (const p of pts.slice().reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
        poly(lo.slice(0, -1).concat(hi.slice(0, -1)).map((p) => [p[0], 0.05, p[2]]), 'rgba(48,58,92,0.28)');
      }
      const lk = EDGES.map((e, i) => ramp(time, K.lines + (i / EDGES.length) * 1.2, 0.5, out));
      EDGES.forEach((e, i) => { if (lk[i] > 0) lineSeg(e, lk[i]); });
      const objs = [];
      for (const L of LOTS) {
        const [x0, x1, z0, z1] = L.box; objs.push({ d: toCam([(x0 + x1) / 2, 4, (z0 + z1) / 2])[2], f: () => house(L, time) });
        if (L.tree) objs.push({ d: toCam([L.tree[0], 4, L.tree[1]])[2], f: () => tree(L.tree, 0) });
        objs.push({ d: toCam([L.person[0], 1, L.person[1]])[2], f: () => voter(L, time) });
      }
      objs.push({ d: toCam([CX - 46, 4, SQ[1] + 20])[2], f: () => house(POLL, time) });
      objs.push({ d: toCam([CX + 32, 8, BOARD.z])[2], f: () => board(time) });
      for (const tr of TREES) { const c = toCam([tr[0], 4, tr[1]]); if (c[2] > NEAR && Math.abs(c[0] / c[2]) < 1.2) objs.push({ d: c[2], f: () => tree(tr, 0) }); }
      // a soft curtain of light rises from each line as it draws, then settles
      EDGES.forEach((e, i) => { const a = lk[i] * (1 - ramp(time, K.lines + 2.4, 1.2)); if (a <= 0.01 || i >= EDGES.length - 4) return;
        if (e[1] === e[3]) { const z = gzw(e[1]); objs.push({ d: toCam([(gxw(e[0]) + gxw(e[2])) / 2, 2, z])[2], f: () => curtain(gxw(e[0]), gxw(e[2]), z, 7 * a, a) }); } });
      objs.sort((a, b) => b.d - a.d).forEach((o) => { if (o.d > NEAR) o.f(); });
      const lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(255,200,130,0.12)'); lg.addColorStop(0.6, 'rgba(255,200,130,0)');
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.1); vg.addColorStop(0, 'rgba(16,30,39,0)'); vg.addColorStop(1, 'rgba(16,30,39,0.38)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      // one fine grain over the whole frame, shifted each frame
      g.globalAlpha = 0.07; g.drawImage(grain, -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1;
      overlay(time);
    }

    // ---- words: on the board (placed with it), the questions, the title ------------------------------
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0, left: 0, top: 0 }, css); return e; };
    const num = (v, c) => `<b style="color:${c}">${v}</b>`;
    const cdot = (c) => `<span style="display:inline-block;width:0.6em;height:0.6em;border-radius:50%;background:${c};margin-right:0.25em;vertical-align:0.05em"></span>`;
    const bVotes = box({ font: '600 56px var(--font-text)', color: P.paper, transformOrigin: '50% 50%' });
    bVotes.innerHTML = `${cdot(P.ochre)}${num(25, P.ochre)} &nbsp; ${cdot(P.terra)}${num(25, P.terraLt)}`;
    const bSeats = box({ font: '700 64px var(--font-text)', color: P.paper, transformOrigin: '50% 50%' });
    bSeats.innerHTML = `${num('4', P.ochre)} <span style="opacity:.6">seats</span> ${num('1', P.terraLt)}`;
    const qs = [['Cheated at the count?', K.q1]].map(([s, at], i) => {
      const e = box({ left: '120px', top: `${470 + i * 92}px`, font: '600 64px var(--font-display)', color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.7)' });
      e.innerHTML = `<span style="position:relative">${s}<span class="x" style="position:absolute;left:-4px;right:-4px;top:54%;height:6px;background:${P.terraLt};transform-origin:left;transform:scaleX(0)"></span></span>`;
      return { e, at, x: e.querySelector('.x') };
    });
    const no = box({ left: '120px', top: '560px', font: '700 72px var(--font-display)', color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.7)' }); no.textContent = 'No.';
    const cover = box({ left: '120px', top: '300px', width: '768px', whiteSpace: 'normal', font: '700 76px/1.08 var(--font-display)', color: '#FFF8EA', textShadow: '0 3px 22px rgba(16,30,39,0.75)' });
    cover.innerHTML = 'SAME VOTES.<br>DIFFERENT WINNER.';
    function onBoard(e, u, v, o, wFrac) {
      // place an element at (u, v) on the board face (0..1), scaled with the board's size on screen
      const { x0, x1, z, y0, y1 } = BOARD, p = toCam([lerp(x0, x1, u), lerp(y1, y0, v), z + 0.2]);
      if (p[2] < NEAR || o <= 0) { e.style.opacity = 0; return; }
      const s = proj(p), wpx = ((x1 - x0) / p[2]) * F, k = (wpx * wFrac) / (e.offsetWidth || 1);
      e.style.opacity = o.toFixed(3); e.style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px) translate(-50%, -50%) scale(${k.toFixed(3)})`;
    }
    function overlay(time) {
      cover.style.opacity = (ramp(time, 0.15, 0.4, out) * (1 - ramp(time, K.cut - 0.3, 0.3))).toFixed(3);
      const aerial = time >= K.cut;
      const flip = ramp(time, K.flip, 0.3, out);
      const bo = aerial ? 1 - ramp(time, K.lines - 0.8, 0.5) : 0;
      onBoard(bVotes, 0.5, 0.3, bo, 0.7);
      onBoard(bSeats, 0.5, 0.72, flip * bo, 0.78);
      bSeats.style.transform += ` scaleY(${Math.max(0.05, flip).toFixed(3)})`;
      for (const Q of qs) { const o = ramp(time, Q.at, 0.35, out) * (1 - ramp(time, K.lines - 0.6, 0.4)); Q.e.style.opacity = o.toFixed(3); Q.x.style.transform = `scaleX(${ramp(time, Q.at + 1.1, 0.35, out).toFixed(3)})`; }
      no.style.opacity = (ramp(time, K.no, 0.3, out) * (1 - ramp(time, K.lines - 0.6, 0.4))).toFixed(3);
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();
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
