// Scene 1 (script v1, p1-p11): the hook. The approved invented town (the 10 x 5 layout and voter colours of
// youtube-coremap.js) drawn in true perspective at golden hour. Shot 1: street level up the central street;
// the voters' shirts take Yellow and Red as the camera passes (25 and 25). Shot 2 (cut on p4): a rising
// aerial over the town square, where a results board flips to Yellow 4, Red 1; the questions; then the
// packed map's district lines glow on the ground, and the title. Faceless figures; counts asserted in code.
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
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const END = t.end - t.start + 1.5;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = {
      paint: T(2) - 0.2,            // shirts take their colours, near to far
      cut: T(4),                    // cut to the aerial; the board flips
      flip: T(4) + 1.6,
      q1: T(6), q2: T(7), no: T(8),
      lines: T(10) - 0.2,           // the five district lines glow on the ground
      title: T(11),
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
      [K.cut, [CX + 70, 58, TD + 190, CX + 20, 8, TD - 10]],
      [K.lines - 0.4, [CX + 40, 120, TD + 250, CX + 10, 0, CZ + 20]],
      [K.title + 0.6, [CX + 10, 330, TD + 230, CX, 0, CZ + 10]],
      [END, [CX + 0, 345, TD + 222, CX, 0, CZ + 8]],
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
    const qs = [['Changed votes?', K.q1], ['Wrong count?', K.q2]].map(([s, at], i) => {
      const e = box({ left: '96px', top: `${80 + i * 92}px`, font: '600 64px var(--font-display)', color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.7)' });
      e.innerHTML = `<span style="position:relative">${s}<span class="x" style="position:absolute;left:-4px;right:-4px;top:54%;height:6px;background:${P.terraLt};transform-origin:left;transform:scaleX(0)"></span></span>`;
      return { e, at, x: e.querySelector('.x') };
    });
    const no = box({ left: '96px', top: '264px', font: '700 72px var(--font-display)', color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.7)' }); no.textContent = 'No.';
    const title = box({ left: '50%', top: '46%', font: '700 120px var(--font-display)', color: '#FFF8EA', letterSpacing: '0.04em', textShadow: '0 4px 30px rgba(16,30,39,0.75)' });
    title.textContent = 'GERRYMANDERING';
    function onBoard(e, u, v, o, wFrac) {
      // place an element at (u, v) on the board face (0..1), scaled with the board's size on screen
      const { x0, x1, z, y0, y1 } = BOARD, p = toCam([lerp(x0, x1, u), lerp(y1, y0, v), z + 0.2]);
      if (p[2] < NEAR || o <= 0) { e.style.opacity = 0; return; }
      const s = proj(p), wpx = ((x1 - x0) / p[2]) * F, k = (wpx * wFrac) / (e.offsetWidth || 1);
      e.style.opacity = o.toFixed(3); e.style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px) translate(-50%, -50%) scale(${k.toFixed(3)})`;
    }
    function overlay(time) {
      const aerial = time >= K.cut;
      const flip = ramp(time, K.flip, 0.3, out);
      const bo = aerial ? 1 - ramp(time, K.lines - 0.8, 0.5) : 0;
      onBoard(bVotes, 0.5, 0.3, bo, 0.7);
      onBoard(bSeats, 0.5, 0.72, flip * bo, 0.78);
      bSeats.style.transform += ` scaleY(${Math.max(0.05, flip).toFixed(3)})`;
      for (const Q of qs) { const o = ramp(time, Q.at, 0.35, out) * (1 - ramp(time, K.lines - 0.6, 0.4)); Q.e.style.opacity = o.toFixed(3); Q.x.style.transform = `scaleX(${ramp(time, Q.at + 1.1, 0.35, out).toFixed(3)})`; }
      no.style.opacity = (ramp(time, K.no, 0.3, out) * (1 - ramp(time, K.lines - 0.6, 0.4))).toFixed(3);
      const to = ramp(time, K.title, 0.6, out); title.style.opacity = to.toFixed(3);
      title.style.transform = `translate(-50%, -50%) scale(${(0.96 + 0.04 * to).toFixed(3)})`;
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();
