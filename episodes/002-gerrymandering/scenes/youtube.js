// Silent animatic of the whole episode (all nine scenes on ESTIMATED timing) for the creator's review.
// Built by concatenating the per-scene files; not the final scenes/youtube.js.

// Scene 1 (script v1, p1-p11): the hook. The approved invented town (the 10 x 5 layout and voter colours of
// youtube-coremap.js) drawn in true perspective at golden hour. Shot 1: street level up the central street;
// the voters' shirts take Yellow and Red as the camera passes (25 and 25). Shot 2 (cut on p4): a rising
// aerial over the town square, where a results board flips to Yellow 4, Red 1; the questions; then the
// packed map's district lines glow on the ground (the title comes once, at the end of Scene 2). Faceless figures; counts asserted in code.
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
      title: T(11),                 // p11: no title here; the lines hold (the title is in Scene 2)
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
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();

// Scene 2 (script v1, p12-p20): what districts are. The approved invented town of Scene 1 (same layout,
// same houses). Shot 1: a descending flight; the town is cut into five districts (the fair rows), ballots
// drop into one box per district and one seat rises from each. Shot 2 (p16): street level behind a census
// worker with a clipboard, a tick over each house counted. Shot 3 (p17): the aerial again; the lines are
// wiped and redrawn (REDISTRICTING). Shot 4 (p18): a desk at night under a lamp; a hand with a pen draws a
// line around one district on purpose (the pen alone, no hand); the title. Faceless figures; counts asserted.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B' };
  const must = (ok, msg) => { if (!ok) throw new Error('scene s02_districts: ' + msg); };

  const COLS = 10, ROWS = 5;
  const GRID = ['RYYYYRRRYY', 'YYYYRYYRRR', 'YRYRRRYRRR', 'YRRYYRRRRR', 'YYRYYRYYYR'];   // as approved (youtube-coremap.js)
  const vote = (c, r) => GRID[r][c];
  must(GRID.join('').split('').filter((v) => v === 'Y').length === 25, '25 Yellow, 25 Red');
  const rowY = GRID.map((s) => s.split('').filter((v) => v === 'Y').length);
  must(rowY.join() === '6,6,3,3,7', 'the row districts: Yellow 3, Red 2');
  const rowWin = rowY.map((y) => (y > 5 ? 'Y' : 'R'));
  // the packed map (for the line drawn at the desk): the all-Red district, as approved
  const D0 = [[7, 1], [7, 2], [7, 3], [8, 1], [8, 2], [8, 3], [9, 1], [9, 2], [9, 3], [9, 4]];
  must(D0.filter(([c, r]) => vote(c, r) === 'Y').length === 0, 'the packed district holds 10 Red voters');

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


  SW.SCENES.s02_districts = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const END = t.end - t.start + 1.5;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = {
      areas: T(13),                 // the five district lines draw in
      vote: T(14),                  // ballots drop into each district's box
      seat: T(15),                  // one seat rises from each box
      census: T(16),                // cut: street level, the census worker
      redraw: T(17),                // cut: aerial; the lines are wiped and redrawn
      desk: T(18),                  // cut: the desk at night
      draw: T(19),                  // the pen draws a line on purpose
      title: T(20),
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
    const PERSON_H = 1.75;
    // ---- the cameras ---------------------------------------------------------------------------------
    const flight = spline([
      [0, [CX + 420, 2600, TD + 2900, CX, 0, CZ]],
      [K.areas, [CX + 220, 900, TD + 980, CX, 0, CZ]],
      [K.vote, [CX + 120, 300, TD + 330, CX, 6, CZ + 8]],
      [K.census, [CX + 80, 230, TD + 250, CX, 8, CZ + 14]],
    ]);
    const WX = X(5) - 0.8, WZ0 = Z(4) + BL - 2, WV = 2.1;           // the census worker's pavement, start, pace
    const wz = (time) => WZ0 - Math.max(0, time - K.census) * WV;
    const street = (time) => { const z = wz(time); return [WX - 4.5, 2.3, z + 7.5, WX + 0.8, 1.9, z - 22]; };
    const redraw = (time) => { const k = io((time - K.redraw) / (K.desk - K.redraw)); return [CX + 90 - 20 * k, 330 + 20 * k, TD + 340 + 10 * k, CX, 6, CZ + 8]; };
    const cam = (time) => (time < K.census ? flight(time) : time < K.redraw ? street(time) : redraw(time));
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
    const fog = (col, w) => mix(col, HAZE, clamp((dist(w) - 500 - C.p[1] * 1.2) / 2600) * 0.6 * (1 - 0.5 * clamp(C.p[1] / 2600)));   // haze by distance beyond the camera's height
    const shade = (col, n, w, dark = 0) => {   // flat illustrated shading: lit side warm, shadow side cool
      const lam = Math.max(0, dot(n, SUN)), lit = mix(col, '#FFF1D6', 0.18 * lam), sh = mix(col, '#40506A', 0.42);
      return mix(fog(mix(sh, lit, 0.25 + 0.75 * lam), w), P.mid, dark);
    };
    // ---- a person, drawn standing at a screen point, `h` px tall (no face, ARCHITECTURE §7a) ---------------
    function person(x, y, h, o) {
      const { coat, skin, hair, sway = 0, dark = 0, long = false, stride = 0, board = false } = o, u = h / 100;
      g.save(); g.translate(x, y); g.rotate(sway * 0.035);
      g.lineCap = 'round'; g.strokeStyle = mix('#2E3640', P.mid, dark); g.lineWidth = 9 * u;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5 * u, -44 * u); g.lineTo(s * 6 * u + s * stride * 11 * u, -2 * u); g.stroke(); }
      const cg = g.createLinearGradient(-16 * u, 0, 16 * u, 0);
      cg.addColorStop(0, mix(mix(coat, '#FFF4DC', 0.2), P.mid, dark)); cg.addColorStop(1, mix(mix(coat, '#3A2A2A', 0.25), P.mid, dark));
      g.fillStyle = cg; g.beginPath(); g.moveTo(-15 * u, -76 * u); g.quadraticCurveTo(0, -82 * u, 15 * u, -76 * u);
      g.lineTo(17 * u, (long ? -30 : -40) * u); g.lineTo(-17 * u, (long ? -30 : -40) * u); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,20,30,0.55)'; g.lineWidth = Math.max(0.8, 1.6 * u); g.stroke();
      g.strokeStyle = mix(mix(coat, '#2A1F1F', 0.2), P.mid, dark); g.lineWidth = 7.5 * u;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 14 * u, -72 * u); g.lineTo(s * 17 * u, -44 * u); g.stroke(); }
      if (board) { g.fillStyle = '#7A5A3A'; g.fillRect(8 * u, -66 * u, 16 * u, 21 * u); g.fillStyle = '#F4EEDF'; g.fillRect(10 * u, -63 * u, 12 * u, 16 * u); }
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
    // the five districts: the rows (grid units -> metres, lines on the streets)
    const gxw = (c) => (c <= 0 ? -ST / 2 : c >= COLS ? TW + ST / 2 : X(c) - ST / 2), gzw = (r) => (r <= 0 ? -ST / 2 : r >= ROWS ? TD + ST / 2 : Z(r) - ST / 2);
    const EDGES = [];
    for (let r = 1; r < ROWS; r++) EDGES.push([0, r, COLS, r]);
    EDGES.push([0, 0, COLS, 0], [0, ROWS, COLS, ROWS], [0, 0, 0, ROWS], [COLS, 0, COLS, ROWS]);
    function lineSeg(e, k) {
      const xa = gxw(e[0]), za = gzw(e[1]), xb = lerp(xa, gxw(e[2]), k), zb = lerp(za, gzw(e[3]), k);
      const hz = e[1] === e[3], w1 = 2.6, w2 = 1.4;
      const band = (w) => (hz ? [[xa, 0.06, za - w], [xb, 0.06, zb - w], [xb, 0.06, zb + w], [xa, 0.06, za + w]] : [[xa - w, 0.06, za], [xb - w, 0.06, zb], [xb + w, 0.06, zb], [xa + w, 0.06, za]]);
      poly(band(w1), 'rgba(16,30,39,0.8)'); poly(band(w2).map((p) => [p[0], 0.07, p[2]]), '#FFF6DA');
    }
    const lineK = (time, i) => {   // drawn in at p13; wiped and drawn again at p17
      const a = ramp(time, K.areas + (i / EDGES.length) * 1.4, 0.6, out);
      if (time < K.redraw) return a;
      const wipe = 1 - ramp(time, K.redraw + 0.4, 0.5), back = ramp(time, K.redraw + 1.2 + (i / EDGES.length) * 1.4, 0.6, out);
      return Math.max(wipe, back);
    };
    function washes(time) {
      const k = ramp(time, K.areas + 0.8, 0.8), s = (r) => ramp(time, K.seat + 0.25 * r + 0.6, 0.6);
      if (k <= 0) return;
      for (let r = 0; r < ROWS; r++) {
        const base = r % 2 ? '#E6D7B4' : '#F3EAD2', col = mix(base, rowWin[r] === 'Y' ? '#EBCB6A' : '#E39A7E', s(r));
        poly([[-ST / 2, 0.05, gzw(r)], [TW + ST / 2, 0.05, gzw(r)], [TW + ST / 2, 0.05, gzw(r + 1)], [-ST / 2, 0.05, gzw(r + 1)]], `rgba(${hex(col).join(',')},${(0.42 * k).toFixed(3)})`);
      }
    }
    // one ballot box per district, on the central street
    const BOX = (r) => [SX, Z(r) + BL / 2];
    function ballotBox(r, time) {
      const [x, z] = BOX(r), a = 4, h = 6.5, k = ramp(time, K.vote - 0.6 + r * 0.12, 0.5, out); if (k <= 0) return;
      const y = (1 - k) * 30;
      const faces = [[[x - a, y, z + a], [x + a, y, z + a], [x + a, y + h, z + a], [x - a, y + h, z + a]], [[x + a, y, z + a], [x + a, y, z - a], [x + a, y + h, z - a], [x + a, y + h, z + a]],
        [[x - a, y, z - a], [x - a, y, z + a], [x - a, y + h, z + a], [x - a, y + h, z - a]]];
      const ink = '#0B141A';
      faces.forEach((f, i) => poly(f, ['#26445A', '#1B3344', '#2E5068'][i], ink, 1.2));
      poly([[x - a, y + h, z - a], [x + a, y + h, z - a], [x + a, y + h, z + a], [x - a, y + h, z + a]], '#3B6280', ink, 1.2);
      poly([[x - 2, y + h + 0.02, z - 0.4], [x + 2, y + h + 0.02, z - 0.4], [x + 2, y + h + 0.02, z + 0.4], [x - 2, y + h + 0.02, z + 0.4]], '#0B141A');
      poly([[x - 2.4, y + 2.2, z + a + 0.02], [x + 2.4, y + 2.2, z + a + 0.02], [x + 2.4, y + 4.6, z + a + 0.02], [x - 2.4, y + 4.6, z + a + 0.02]], '#E8DFCC');
      // ballots: paper slips falling into the slot while the district votes
      if (time > K.vote && time < K.census) for (let j = 0; j < 3; j++) {
        const ph = ((time - K.vote) * 0.9 + j / 3 + r * 0.17) % 1, by = y + h + 0.3 + (1 - ph) * 16, o = clamp(ph * 6) * clamp((1 - ph) * 8);
        if (o < 0.05) continue; const tw = Math.sin((time + j) * 3) * 0.6;
        poly([[x - 1.8, by, z - 0.05 + tw * 0.2], [x + 1.8, by + tw * 0.4, z - 0.05], [x + 1.8, by + 2.4 + tw * 0.4, z + 0.05], [x - 1.8, by + 2.4, z + 0.05]], `rgba(255,250,236,${o.toFixed(3)})`, `rgba(60,60,60,${(0.6 * o).toFixed(3)})`, 0.8);
      }
    }
    function seat(r, time) {   // one seat per district: a token rises from the box in the winner's colour
      const k = ramp(time, K.seat + 0.25 * r, 0.7, out); if (k <= 0) return;
      const [x, z] = BOX(r), c = toCam([x, 6.5 + k * 22, z]); if (c[2] < NEAR) return;
      const s = proj(c), rad = (8 / c[2]) * F, col = rowWin[r] === 'Y' ? P.ochre : P.terra;
      const gl = g.createRadialGradient(s[0], s[1], rad * 0.5, s[0], s[1], rad * 2.4); gl.addColorStop(0, `rgba(255,236,190,${(0.45 * k).toFixed(3)})`); gl.addColorStop(1, 'rgba(255,236,190,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(s[0], s[1], rad * 2.4, 0, 7); g.fill();
      g.globalAlpha = k; g.fillStyle = '#0B141A'; g.beginPath(); g.arc(s[0], s[1] + rad * 0.14, rad * 1.04, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(s[0], s[1], rad, 0, 7); g.fill();
      g.strokeStyle = '#FFF6DA'; g.lineWidth = Math.max(1.5, rad * 0.14); g.beginPath(); g.arc(s[0], s[1], rad * 0.72, 0, 7); g.stroke();
      g.globalAlpha = 1;
    }
    function voter(L, time) {
      const [x, z] = L.person, c = toCam([x, 0, z]); if (c[2] < NEAR) return;
      const s = proj(c), hm = lerp(1.75, 6.5, clamp((C.p[1] - 2) / 120));
      const hpx = (hm / c[2]) * F; if (hpx < 3) return;
      const coat = L.v === 'Y' ? P.ochre : P.terra;
      g.fillStyle = 'rgba(40,46,80,0.25)'; g.beginPath(); g.ellipse(s[0] + hpx * 0.12, s[1], hpx * 0.2, hpx * 0.05, 0, 0, 7); g.fill();
      person(s[0], s[1], hpx, { coat, skin: L.skin, hair: L.hair, sway: Math.sin(time * 1.2 + L.ph), long: L.long });
      // counted: a paper tick over each house the census worker has passed
      if (time >= K.census && time < K.redraw && (L.c === 4 || L.c === 5) && wz(time) < z - 2 && c[2] > 14) {
        const k = ramp(time, K.census + (WZ0 - (z - 2)) / WV, 0.4, out), p = proj(toCam([x, hm + 1.6, z])), sz = (1.3 / c[2]) * F;
        g.globalAlpha = k; g.fillStyle = '#FFF6DA'; g.strokeStyle = '#2E3640'; g.lineWidth = Math.max(1, sz * 0.12);
        g.beginPath(); g.roundRect(p[0] - sz, p[1] - sz, sz * 2, sz * 2, sz * 0.3); g.fill(); g.stroke();
        g.strokeStyle = '#3F7A4A'; g.lineWidth = Math.max(1.5, sz * 0.28); g.lineCap = 'round';
        g.beginPath(); g.moveTo(p[0] - sz * 0.5, p[1]); g.lineTo(p[0] - sz * 0.1, p[1] + sz * 0.45); g.lineTo(p[0] + sz * 0.55, p[1] - sz * 0.5); g.stroke(); g.globalAlpha = 1;
      }
    }
    function worker(time) {
      const z = wz(time), c = toCam([WX, 0, z]); if (c[2] < NEAR) return;
      const s = proj(c), hpx = (PERSON_H / c[2]) * F, ph = (time - K.census) * WV * 1.6, bob = Math.abs(Math.sin(ph)) * hpx * 0.015;
      g.fillStyle = 'rgba(40,46,80,0.28)'; g.beginPath(); g.ellipse(s[0] + hpx * 0.12, s[1], hpx * 0.2, hpx * 0.05, 0, 0, 7); g.fill();
      person(s[0], s[1] - bob, hpx, { coat: '#5E7C99', skin: '#B57A55', hair: '#2A211C', stride: Math.sin(ph), board: true });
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

    const grain = document.createElement('canvas'); grain.width = W + 128; grain.height = H + 128;
    { const gg = grain.getContext('2d'), im = gg.createImageData(grain.width, grain.height), rq = SW.rng(SW.seed('grain'));
      for (let i = 0; i < im.data.length; i += 4) { const v = (rq() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gg.putImageData(im, 0, 0); }
    // ---- the desk at night (2D, lit by a lamp) -------------------------------------------------------
    const MAPW = 1000, CELL = 100, MX = (W - MAPW) / 2, MY = H * 0.56 - 250;
    const mp = (c, r) => [MX + c * CELL - 7, MY + r * CELL - 7];        // a grid corner on the paper
    const LOOP = (() => {   // the packed all-Red district's outline, in order (cell corners)
      const inD = (c, r) => D0.some(([a, b]) => a === c && b === r), seg = [];
      for (const [c, r] of D0) {
        if (!inD(c, r - 1)) seg.push([[c, r], [c + 1, r]]); if (!inD(c + 1, r)) seg.push([[c + 1, r], [c + 1, r + 1]]);
        if (!inD(c, r + 1)) seg.push([[c + 1, r + 1], [c, r + 1]]); if (!inD(c - 1, r)) seg.push([[c, r + 1], [c, r]]);
      }
      const loop = [seg[0][0], seg[0][1]]; seg.splice(0, 1);
      while (seg.length) { const e = loop[loop.length - 1], i = seg.findIndex((s) => s[0][0] === e[0] && s[0][1] === e[1]); loop.push(seg[i][1]); seg.splice(i, 1); }
      return loop.map(([c, r]) => mp(c, r));
    })();
    const LEN = LOOP.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - LOOP[i][0], p[1] - LOOP[i][1]), 0);
    function along(k) {   // the point at fraction k of the outline, and the drawn part
      let d = k * LEN; const pts = [LOOP[0]];
      for (let i = 1; i < LOOP.length; i++) { const a = LOOP[i - 1], b = LOOP[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d <= l) { const p = [lerp(a[0], b[0], d / l), lerp(a[1], b[1], d / l)]; pts.push(p); return pts; } pts.push(b); d -= l; }
      return pts;
    }
    // the pen alone (no hand): a fountain pen leaning right, nib at (x, y), with its shadow on the paper
    const ANG = 0.5;
    function pen(x, y, k, lift) {
      g.save(); g.translate(x, y); g.rotate(ANG);
      // the shadow: lands further from the nib the higher the pen is lifted
      g.save(); g.translate(26 + lift * 30, 20 + lift * 22); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(10,8,6,0.5)';
      g.beginPath(); g.roundRect(-11, -420, 22, 392, 11); g.fill(); g.restore();
      // the barrel, cap band and clip
      const bg = g.createLinearGradient(-14, 0, 14, 0); bg.addColorStop(0, '#5A2A22'); bg.addColorStop(0.3, '#8E3B2C'); bg.addColorStop(0.55, '#3A1712'); bg.addColorStop(1, '#1E0C09');
      g.fillStyle = bg; g.beginPath(); g.roundRect(-13, -430, 26, 360, 12); g.fill();
      g.fillStyle = '#2A2A2C'; g.beginPath(); g.moveTo(-13, -72); g.lineTo(13, -72); g.lineTo(8, -34); g.lineTo(-8, -34); g.closePath(); g.fill();   // the grip
      const gold = g.createLinearGradient(-14, 0, 14, 0); gold.addColorStop(0, '#8A6A2E'); gold.addColorStop(0.35, '#F2D58C'); gold.addColorStop(1, '#6E5220');
      g.fillStyle = gold; g.fillRect(-13, -84, 26, 10); g.fillRect(-13, -250, 26, 7);
      g.fillRect(9, -420, 6, 130); g.beginPath(); g.arc(12, -292, 5, 0, 7); g.fill();
      // the nib
      g.fillStyle = gold; g.beginPath(); g.moveTo(-8, -36); g.lineTo(8, -36); g.quadraticCurveTo(7, -14, 0.8, 0); g.lineTo(-0.8, 0); g.quadraticCurveTo(-7, -14, -8, -36); g.closePath(); g.fill();
      g.strokeStyle = '#3A2A10'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -24); g.stroke(); g.beginPath(); g.arc(0, -24, 2, 0, 7); g.stroke();
      // the lamp's highlight along the barrel
      g.strokeStyle = `rgba(255,226,180,${(0.55 * k).toFixed(3)})`; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, -400); g.lineTo(-6, -260); g.moveTo(-6, -240); g.lineTo(-6, -95); g.stroke();
      g.restore();
    }
    function desk(time) {
      const s = 1 + 0.16 * io((time - K.desk) / (END - K.desk)), lamp = ramp(time, K.desk, 0.8, out);
      g.setTransform(s, 0, 0, s, (1 - s) * W * 0.62, (1 - s) * H * 0.5);   // a slow push-in toward the drawn district
      g.fillStyle = '#0B141A'; g.fillRect(-50, -50, W + 100, H + 100);
      const wd = g.createLinearGradient(0, 0, 0, H); wd.addColorStop(0, '#2A1F18'); wd.addColorStop(1, '#3B2A1E'); g.fillStyle = wd; g.fillRect(-50, -50, W + 100, H + 100);
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const y = i * 46 + 10; g.beginPath(); g.moveTo(-50, y); g.bezierCurveTo(W * 0.3, y + 12, W * 0.7, y - 10, W + 50, y + 6); g.stroke(); }
      g.save(); g.translate(W / 2, H * 0.56); g.rotate(-0.035); g.translate(-W / 2, -H * 0.56);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(MX - 70 + 14, MY - 70 + 18, MAPW + 140, 640);
      g.fillStyle = '#EDE3CC'; g.fillRect(MX - 70, MY - 70, MAPW + 140, 640);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const [x, y] = mp(c, r); g.fillStyle = '#DCD2BA'; g.fillRect(x + 7, y + 7, CELL - 14, CELL - 14);
        g.fillStyle = vote(c, r) === 'Y' ? P.ochre : P.terra; g.beginPath(); g.arc(x + CELL / 2, y + CELL / 2, 14, 0, 7); g.fill();
      }
      g.strokeStyle = 'rgba(70,70,70,0.45)'; g.lineWidth = 2; g.setLineDash([10, 8]);
      for (let r = 0; r <= ROWS; r++) { const a = mp(0, r), b = mp(COLS, r); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      g.setLineDash([]);
      // the pen's line, drawn on purpose around ten Red voters
      const k = ramp(time, K.draw, 3.6, clamp), pts = along(k);
      if (k > 0) { g.strokeStyle = '#A8371F'; g.lineWidth = 7; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }
      const tip = pts[pts.length - 1], hov = 1 - ramp(time, K.draw - 0.2, 0.4), enter = ramp(time, K.desk + 1.2, 1.6, out);
      const hx = lerp(W + 500, tip[0] + hov * 14, enter), hy = lerp(-500, tip[1] - hov * 10 + Math.sin(time * 1.3) * 3 * hov, enter);
      g.restore();
      g.save(); g.translate(W / 2, H * 0.56); g.rotate(-0.035); g.translate(-W / 2, -H * 0.56); const gone = ramp(time, K.title - 0.7, 1.0); pen(hx + gone * 700, hy - gone * 900, lamp, hov + gone * 2);   // the pen lifts away before the title g.restore();
      // the lamp: a warm pool from the upper left; the rest of the room in the dark
      const lp = g.createRadialGradient(W * 0.42, H * 0.42, 60, W * 0.5, H * 0.55, 1000); lp.addColorStop(0, `rgba(255,196,120,${(0.28 * lamp).toFixed(3)})`); lp.addColorStop(1, 'rgba(255,196,120,0)');
      g.fillStyle = lp; g.fillRect(-50, -50, W + 100, H + 100);
      const dk = g.createRadialGradient(W * 0.48, H * 0.52, 300, W * 0.5, H * 0.5, 1150); dk.addColorStop(0, 'rgba(8,14,20,0)'); dk.addColorStop(1, `rgba(8,14,20,${(0.92 - 0.1 * lamp).toFixed(3)})`);
      g.fillStyle = dk; g.fillRect(-50, -50, W + 100, H + 100);
      g.fillStyle = '#1F3A2E'; g.beginPath(); g.moveTo(80, -40); g.lineTo(420, -40); g.lineTo(380, 90); g.lineTo(120, 90); g.closePath(); g.fill();
      const bulb = g.createRadialGradient(250, 96, 4, 250, 96, 160); bulb.addColorStop(0, `rgba(255,236,190,${lamp.toFixed(3)})`); bulb.addColorStop(1, 'rgba(255,236,190,0)');
      g.fillStyle = bulb; g.fillRect(60, -40, 400, 320);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }

    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      if (time >= K.desk) { desk(time); g.globalAlpha = 0.08; g.drawImage(grain, -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1; overlay(time); return; }
      setCam(time);
      drawSky(time);
      drawGround(time);
      for (const L of LOTS) {
        const x0 = X(L.c), z0 = Z(L.r);
        poly([[x0, 0.03, z0], [x0 + BL, 0.03, z0], [x0 + BL, 0.03, z0 + BL], [x0, 0.03, z0 + BL]], fog((L.c + L.r) % 2 ? '#A6CB7C' : '#9CC46E', [x0, 0, z0]));
        poly([[x0 + 2, 0.04, z0 + BL - 4], [x0 + BL - 2, 0.04, z0 + BL - 4], [x0 + BL - 2, 0.04, z0 + BL - 2.5], [x0 + 2, 0.04, z0 + BL - 2.5]], fog('#E9E1CF', [x0, 0, z0]));
      }
      washes(time);
      for (const L of LOTS) {
        const [x0, x1, z0, z1, h, rh] = L.box, zm = (z0 + z1) / 2, k = -1 / SUN[1];
        const pts = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]];
        for (const p of [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [x0, h + rh, zm], [x1, h + rh, zm]]) pts.push([p[0] + SUN[0] * p[1] * k, 0, p[2] + SUN[2] * p[1] * k]);
        pts.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
        const cr = (o, a, b) => (a[0] - o[0]) * (b[2] - o[2]) - (a[2] - o[2]) * (b[0] - o[0]), lo = [], hi = [];
        for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (const p of pts.slice().reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
        poly(lo.slice(0, -1).concat(hi.slice(0, -1)).map((p) => [p[0], 0.05, p[2]]), 'rgba(48,58,92,0.28)');
      }
      EDGES.forEach((e, i) => { const k = lineK(time, i); if (k > 0) lineSeg(e, k); });
      const objs = [];
      for (const L of LOTS) {
        const [x0, x1, z0, z1] = L.box; objs.push({ d: toCam([(x0 + x1) / 2, 4, (z0 + z1) / 2])[2], f: () => house(L, time) });
        if (L.tree) objs.push({ d: toCam([L.tree[0], 4, L.tree[1]])[2], f: () => tree(L.tree, 0) });
        objs.push({ d: toCam([L.person[0], 1, L.person[1]])[2], f: () => voter(L, time) });
      }
      if (time < K.census) for (let r = 0; r < ROWS; r++) { const [x, z] = BOX(r); objs.push({ d: toCam([x, 2, z])[2], f: () => ballotBox(r, time) }); }
      if (time >= K.census && time < K.redraw) objs.push({ d: toCam([WX, 1, wz(time)])[2], f: () => worker(time) });
      for (const tr of TREES) { const c = toCam([tr[0], 4, tr[1]]); if (c[2] > NEAR && Math.abs(c[0] / c[2]) < 1.2) objs.push({ d: c[2], f: () => tree(tr, 0) }); }
      objs.sort((a, b) => b.d - a.d).forEach((o) => { if (o.d > NEAR) o.f(); });
      if (time < K.census) for (let r = 0; r < ROWS; r++) seat(r, time);
      const lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(255,200,130,0.12)'); lg.addColorStop(0.6, 'rgba(255,200,130,0)');
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.1); vg.addColorStop(0, 'rgba(16,30,39,0)'); vg.addColorStop(1, 'rgba(16,30,39,0.38)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      g.globalAlpha = 0.07; g.drawImage(grain, -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1;
      overlay(time);
    }

    // ---- words: small labels in the scene, a source line, the title ----------------------------------
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
    const lab = { font: '600 56px var(--font-text)', color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.75)', left: '96px', top: '80px' };
    const one = box(lab); one.innerHTML = `1 district <span style="opacity:.6">·</span> 1 seat`;
    const cen = box(Object.assign({}, lab, { letterSpacing: '0.12em' })); cen.textContent = 'CENSUS';
    const red = box(Object.assign({}, lab, { letterSpacing: '0.12em' })); red.textContent = 'REDISTRICTING';
    const src = box({ left: '96px', bottom: '54px', font: '500 44px var(--font-text)', color: 'rgba(255,248,234,0.82)', textShadow: '0 2px 12px rgba(16,30,39,0.8)' });
    src.textContent = 'Source: Brennan Center for Justice; Wikipedia';
    const title = box({ left: '50%', top: '70px', font: '700 120px var(--font-display)', color: '#FFE9C2', letterSpacing: '0.04em', textShadow: '0 0 40px rgba(255,190,110,0.45), 0 4px 30px rgba(8,14,20,0.9)' });
    title.textContent = 'GERRYMANDERING';
    const show = (e, a, b) => { e.style.opacity = (ramp(window.__t, a, 0.4, out) * (1 - ramp(window.__t, b - 0.4, 0.4))).toFixed(3); };
    function overlay(time) {
      window.__t = time;
      show(one, K.seat + 0.6, K.census);
      show(cen, K.census + 0.5, K.redraw);
      show(red, K.redraw + 0.3, K.desk);
      show(src, K.census + 0.5, K.desk);
      const to = ramp(time, K.title, 0.7, out); title.style.opacity = to.toFixed(3);
      title.style.transform = `translate(-50%, 0) scale(${(0.96 + 0.04 * to).toFixed(3)})`;
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();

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


window.SW.SCENES.s03_same_voters = window.SW.SCENES.core;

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


window.SW.SCENES.s04_pack_crack = window.SW.SCENES.packcrack;

// Scene 5 (script v1, p50-p57): where the word came from. A print shop at dawn (illustrated: type cases,
// a hand press, light through a window, dust; no people). The real Boston Gazette page of 26 March 1812
// (Library of Congress, public domain; scenes/assets/licences.json) lifts from the press; the camera moves
// into the cartoon; GERRY + SALAMANDER; the figure card (one account: History.com); then the cartoon's
// outline, traced by hand from the page, lifts off and becomes the modern packed district line of the
// episode's town. Gerry appears only as a name card.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B' };
  const must = (ok, msg) => { if (!ok) throw new Error('scene s05_1812: ' + msg); };
  const GRID = ['RYYYYRRRYY', 'YYYYRYYRRR', 'YRYRRRYRRR', 'YRRYYRRRRR', 'YYRYYRYYYR'];   // as approved (youtube-coremap.js)
  const D0 = [[7, 1], [7, 2], [7, 3], [8, 1], [8, 2], [8, 3], [9, 1], [9, 2], [9, 3], [9, 4]];
  must(D0.every(([c, r]) => GRID[r][c] === 'R'), 'the packed district holds 10 Red voters');
  // the cartoon's outline (the Essex South district as drawn), traced by hand in the page's pixels (800 x 1130)
  const TRACE = [[186.7, 210.0], [203.3, 180.8], [224.2, 151.7], [238.8, 140.0], [257.5, 144.2], [278.3, 152.5], [299.2, 157.9], [315.8, 149.6], [332.5, 139.2], [353.3, 134.2], [378.3, 135.8], [399.2, 142.5], [416.7, 145.4], [433.3, 157.9], [449.2, 176.7], [453.3, 190.0], [450.0, 200.0], [441.7, 200.8], [447.1, 227.5], [435.8, 210.0], [426.2, 199.2], [413.8, 191.2], [403.3, 178.8], [390.8, 171.7], [374.2, 167.5], [353.3, 168.3], [336.7, 166.2], [326.2, 166.2], [315.8, 173.3], [305.4, 185.8], [292.9, 193.3], [285.8, 189.2], [275.0, 181.7], [256.7, 181.7], [260.8, 235.0], [269.2, 276.7], [278.3, 295.4], [273.3, 305.8], [272.5, 316.2], [288.8, 326.7], [298.3, 340.0], [300.8, 360.0], [303.3, 377.5], [316.7, 368.3], [327.5, 376.7], [320.0, 394.2], [336.7, 409.2], [333.3, 426.7], [315.8, 431.7], [303.3, 433.3], [286.7, 443.3], [261.7, 443.3], [234.6, 449.6], [222.1, 460.0], [213.8, 472.5], [203.3, 478.8], [186.7, 480.8], [181.7, 468.3], [190.8, 455.8], [201.2, 447.5], [205.4, 435.0], [204.2, 401.7], [207.5, 360.0], [212.5, 341.2], [227.5, 327.5], [230.4, 305.0], [220.0, 295.8], [197.5, 285.0], [189.2, 268.3], [185.8, 235.0]];
  const PAGE = { src: 'episode/assets/gerrymander_1812.jpg', w: 800, h: 1130, cart: [300, 300] };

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

  SW.SCENES.s05_1812 = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const END = t.end - t.start + 2.5;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = {
      cards: T(51),                 // Massachusetts, 1812 · Governor Elbridge Gerry
      lift: T(53),                  // the page lifts from the press
      push: T(53) + 2.6,            // into the cartoon
      word: T(54),                  // GERRY + SALAMANDER -> GERRY-MANDER
      fig: T(55),                   // the figure card
      back: T(56),                  // the card goes; the page settles
      trace: T(56) + 1.2,           // the outline glows on the cartoon
      modern: T(57) - 0.4,          // the outline lifts off and becomes the modern line
    };
    let lastT = 0;
    const img = new Image(); img.onload = () => frame(lastT); img.src = PAGE.src;
    const q = SW.rng(SW.seed('s05-shop'));
    const MOTES = Array.from({ length: 140 }, () => [q(), q(), 0.6 + q() * 1.8, q() * 6]);
    const SHEETS = [[760, 0.9], [930, 1.1], [1110, 0.95], [1300, 1.05], [1480, 1]];

    // ---- the print shop (2D, three depth layers; a slow push toward the press) ------------------------
    function layerT(f, time) {   // a parallax push: nearer layers scale and drift more
      const k = io(time / Math.max(1, K.lift)), s = 1 + 0.1 * k * f, cx = 1080, cy = 560;
      g.setTransform(s, 0, 0, s, cx - cx * s - 40 * k * f, cy - cy * s);
    }
    function shop(time) {
      // back: the wall, the window with dawn outside, the drying line, the type cases
      layerT(0.6, time);
      const wall = g.createLinearGradient(0, 0, W, 0); wall.addColorStop(0, '#4A3828'); wall.addColorStop(0.35, '#5C4530'); wall.addColorStop(1, '#2A1F17');
      g.fillStyle = wall; g.fillRect(-100, -100, W + 200, 1000);
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 40; i++) g.fillRect(-100 + i * 54, -100, 2, 1000);
      const sky = g.createLinearGradient(0, 150, 0, 620); sky.addColorStop(0, '#9DB6C8'); sky.addColorStop(0.6, '#F3D3A6'); sky.addColorStop(1, '#F7B98A');
      g.fillStyle = sky; g.fillRect(300, 150, 320, 470);
      g.fillStyle = 'rgba(70,60,70,0.55)'; for (const [x, w, h] of [[300, 70, 120], [372, 50, 160], [424, 90, 100], [516, 40, 190], [558, 62, 130]]) g.fillRect(x, 620 - h, w, h);
      g.fillStyle = 'rgba(70,60,70,0.55)'; g.fillRect(528, 410, 14, 30);   // a chimney
      g.strokeStyle = '#2A1D14'; g.lineWidth = 14; g.strokeRect(300, 150, 320, 470);
      g.lineWidth = 7; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(300 + i * 320 / 3, 150); g.lineTo(300 + i * 320 / 3, 620); g.stroke(); }
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(300, 150 + i * 470 / 4); g.lineTo(620, 150 + i * 470 / 4); g.stroke(); }
      g.fillStyle = '#3A2A1E'; g.fillRect(280, 620, 360, 26);
      // the drying line with printed sheets
      g.strokeStyle = 'rgba(30,20,14,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(680, 80); g.quadraticCurveTo(1150, 120, 1640, 84); g.stroke();
      for (const [x, s] of SHEETS) {
        const y = 80 + 40 * Math.sin(((x - 680) / 960) * Math.PI) * 0.9, sw = Math.sin(time * 0.6 + x) * 0.02;
        g.save(); g.translate(x, y); g.rotate(sw); g.fillStyle = '#E7DCC2'; g.fillRect(-60 * s, 0, 120 * s, 160 * s);
        g.fillStyle = 'rgba(60,50,40,0.35)'; for (let r = 0; r < 12; r++) g.fillRect(-50 * s, 14 * s + r * 11 * s, (r % 4 === 3 ? 60 : 100) * s, 3 * s);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-60 * s, 150 * s, 120 * s, 10 * s); g.restore();
      }
      // the type cases: a cabinet of shallow drawers with a sloped case on top
      g.fillStyle = '#3B2A1C'; g.fillRect(1380, 400, 440, 470);
      for (let r = 0; r < 7; r++) for (let c = 0; c < 3; c++) { const x = 1396 + c * 140, y = 414 + r * 64;
        g.fillStyle = '#5A4029'; g.fillRect(x, y, 128, 54); g.fillStyle = 'rgba(255,220,170,0.08)'; g.fillRect(x, y, 128, 6);
        g.fillStyle = '#C9A15A'; g.beginPath(); g.arc(x + 64, y + 30, 5, 0, 7); g.fill(); }
      g.fillStyle = '#4A3424'; g.beginPath(); g.moveTo(1370, 400); g.lineTo(1830, 400); g.lineTo(1800, 330); g.lineTo(1400, 330); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,12,8,0.7)'; g.lineWidth = 2; for (let i = 1; i < 14; i++) { const x = 1400 + i * 28.5; g.beginPath(); g.moveTo(x, 332); g.lineTo(x - 2 + (i - 7) * 0.6, 398); g.stroke(); }
      for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(1392 - i * 2, 330 + i * 23); g.lineTo(1808 + i * 2, 330 + i * 23); g.stroke(); }
      // the floor
      const fl = g.createLinearGradient(0, 860, 0, 1180); fl.addColorStop(0, '#3A2A1D'); fl.addColorStop(1, '#1C140E'); g.fillStyle = fl; g.fillRect(-100, 860, W + 200, 400);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; for (let i = -10; i < 30; i++) { g.beginPath(); g.moveTo(960 + i * 60, 860); g.lineTo(960 + i * 200, 1180); g.stroke(); }
      // mid: the hand press
      layerT(1, time);
      const wood = (x, y, w, h) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#7A5232'); gr.addColorStop(0.4, '#5C3C24'); gr.addColorStop(1, '#2E1E12'); g.fillStyle = gr; g.fillRect(x, y, w, h); };
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(1090, 905, 420, 30, 0, 0, 7); g.fill();
      wood(900, 250, 56, 650); wood(1214, 250, 56, 650);          // the cheeks (uprights)
      wood(870, 230, 430, 74); wood(886, 420, 400, 40);            // the head and the shelf
      g.fillStyle = '#3A3A3C'; g.fillRect(1072, 300, 26, 160);     // the screw
      g.strokeStyle = 'rgba(200,200,200,0.35)'; g.lineWidth = 2; for (let y = 308; y < 456; y += 12) { g.beginPath(); g.moveTo(1072, y); g.lineTo(1098, y + 6); g.stroke(); }
      g.strokeStyle = '#2A2A2C'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(1085, 470); g.lineTo(1400, 520); g.stroke();   // the bar
      g.fillStyle = '#4A3020'; g.beginPath(); g.arc(1400, 520, 14, 0, 7); g.fill();
      wood(980, 470, 210, 46);                                     // the platen
      wood(760, 640, 680, 40);                                     // the carriage
      wood(780, 680, 34, 220); wood(1390, 680, 34, 220);
      g.fillStyle = '#E8DDC4'; g.beginPath(); g.moveTo(1010, 640); g.lineTo(1170, 640); g.lineTo(1188, 626); g.lineTo(1022, 626); g.closePath(); g.fill();   // a sheet on the bed
      g.strokeStyle = '#2E1E12'; g.lineWidth = 6; g.strokeRect(780, 560, 200, 80);   // the tympan frame, raised
      // the light: a shaft from the window across the press and floor, with dust in it
      layerT(0.8, time);
      g.globalCompositeOperation = 'lighter';
      const sh = g.createLinearGradient(400, 200, 1100, 1000); sh.addColorStop(0, 'rgba(255,214,150,0.22)'); sh.addColorStop(1, 'rgba(255,214,150,0.02)');
      g.fillStyle = sh; g.beginPath(); g.moveTo(300, 150); g.lineTo(620, 150); g.lineTo(1320, 1080); g.lineTo(760, 1080); g.lineTo(300, 620); g.closePath(); g.fill();
      for (const [u, v, r, ph] of MOTES) {
        const k = (v + time * 0.012) % 1, x = lerp(300, 760, u) + k * 640 + Math.sin(time * 0.5 + ph) * 12, y = lerp(150, 620, u * 0.3) + k * 700;
        const a = 0.35 + 0.35 * Math.sin(time * 1.3 + ph); g.fillStyle = `rgba(255,236,200,${a.toFixed(3)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      // front: a composing table's corner with a tray of type, out of focus
      layerT(1.6, time);
      g.filter = 'blur(5px)';
      g.fillStyle = '#20160F'; g.beginPath(); g.moveTo(-60, 880); g.lineTo(560, 840); g.lineTo(620, 1140); g.lineTo(-60, 1140); g.closePath(); g.fill();
      g.fillStyle = '#2E2016'; g.fillRect(40, 860, 380, 70);
      g.fillStyle = 'rgba(150,150,155,0.22)'; for (let i = 0; i < 26; i++) g.fillRect(56 + (i % 13) * 27, 870 + Math.floor(i / 13) * 28, 20, 20);
      g.filter = 'none';
      g.setTransform(1, 0, 0, 1, 0, 0);
      const vg = g.createRadialGradient(900, 520, 300, 960, 540, 1200); vg.addColorStop(0, 'rgba(10,8,6,0)'); vg.addColorStop(1, 'rgba(10,8,6,0.75)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
    }

    // ---- the page: from the press bed, up to the camera, then into the cartoon -------------------------
    function pagePose(time) {   // screen centre (x, y), pixels per page pixel, rotation; the page point placed at the centre
      const a = io((time - K.lift) / 2.2), b = io((time - K.push) / 3.2), c = io((time - K.back) / 2.5) * 0.25;
      const s0 = 0.2, s1 = 0.92, s2 = 2.5, s3 = 2.1;
      const s = b <= 0 ? lerp(s0, s1, a) : lerp(lerp(s1, s2, b), s3, c);
      const fx = b <= 0 ? PAGE.w / 2 : lerp(PAGE.w / 2, PAGE.cart[0], b), fy = b <= 0 ? PAGE.h / 2 : lerp(PAGE.h / 2, PAGE.cart[1], b);
      return { x: lerp(1100, 960, a), y: lerp(620, 540, a), s, rot: lerp(-0.12, 0.012, a) * (1 - b), fx, fy, o: clamp((time - K.lift) / 0.4) };
    }
    const toScreen = (p, px, py) => { const dx = (px - p.fx) * p.s, dy = (py - p.fy) * p.s, c = Math.cos(p.rot), s = Math.sin(p.rot); return [p.x + dx * c - dy * s, p.y + dx * s + dy * c]; };
    function page(time) {
      const p = pagePose(time); if (p.o <= 0 || !img.complete) return p;
      g.save(); g.globalAlpha = p.o; g.translate(p.x, p.y); g.rotate(p.rot); g.scale(p.s, p.s); g.translate(-p.fx, -p.fy);
      g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40 / p.s; g.shadowOffsetY = 18 / p.s;
      g.drawImage(img, 0, 0, PAGE.w, PAGE.h); g.shadowColor = 'transparent';
      // the page lit warm from the window side
      const lt = g.createLinearGradient(0, 0, PAGE.w, PAGE.h); lt.addColorStop(0, 'rgba(255,214,150,0.16)'); lt.addColorStop(1, 'rgba(40,20,10,0.18)');
      g.fillStyle = lt; g.fillRect(0, 0, PAGE.w, PAGE.h);
      g.restore(); return p;
    }

    // ---- the outline: traced on the cartoon, then lifted off into the modern packed line --------------
    const N = 240;
    function resample(pts) {   // N points evenly along a closed outline
      const L = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
      const out = []; let j = 1;
      for (let n = 0; n < N; n++) { const d = (n / N) * L[L.length - 1]; while (L[j] < d) j++; const a = pts[j - 1], b = pts[j % pts.length], k = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]); }
      return out;
    }
    const CELL = 92, MX = (W - CELL * 10) / 2, MY = 560 - CELL * 2.5;
    const LOOP = (() => {
      const inD = (c, r) => D0.some(([a, b]) => a === c && b === r), seg = [];
      for (const [c, r] of D0) {
        if (!inD(c, r - 1)) seg.push([[c, r], [c + 1, r]]); if (!inD(c + 1, r)) seg.push([[c + 1, r], [c + 1, r + 1]]);
        if (!inD(c, r + 1)) seg.push([[c + 1, r + 1], [c, r + 1]]); if (!inD(c - 1, r)) seg.push([[c, r + 1], [c, r]]);
      }
      const loop = [seg[0][0]]; let e = seg[0][1]; seg.splice(0, 1);
      while (seg.length) { loop.push(e); const i = seg.findIndex((s) => s[0][0] === e[0] && s[0][1] === e[1]); e = seg[i][1]; seg.splice(i, 1); }
      return loop.map(([c, r]) => [MX + c * CELL, MY + r * CELL]);
    })();
    const A = resample(TRACE), B0 = resample(LOOP);
    // start the modern loop where it lies nearest the cartoon's first point, so the morph does not twist
    function aligned(Ascr) { let best = 0, bd = 1e18; for (let o = 0; o < N; o += 2) { let d = 0; for (let i = 0; i < N; i += 8) { const p = Ascr[i], q2 = B0[(i + o) % N]; d += (p[0] - q2[0]) ** 2 + (p[1] - q2[1]) ** 2; } if (d < bd) { bd = d; best = o; } } return B0.map((_, i) => B0[(i + best) % N]); }
    let B = null;
    function outline(time, p) {
      const k = ramp(time, K.trace, 2.4, (x) => clamp(x)); if (k <= 0) return;
      const m = io((time - K.modern) / 1.8), Ascr = A.map(([x, y]) => toScreen(p, x, y));
      if (!B) B = aligned(Ascr);
      const pts = Ascr.map((a, i) => [lerp(a[0], B[i][0], m), lerp(a[1], B[i][1], m)]), n = Math.max(2, Math.round(k * N));
      g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
      g.shadowColor = 'rgba(255,190,120,0.9)'; g.shadowBlur = 18;
      g.strokeStyle = m > 0.5 ? '#FFF6DA' : P.terra; g.lineWidth = lerp(6, 7, m);
      g.beginPath(); for (let i = 0; i < n; i++) (i ? g.lineTo : g.moveTo).call(g, pts[i][0], pts[i][1]); if (k >= 1) g.closePath(); g.stroke();
      g.restore();
    }
    function modernMap(time) {   // the town's 50 voters as dots on midnight, around the line
      const m = ramp(time, K.modern + 0.6, 1.2, out); if (m <= 0) return;
      g.fillStyle = `rgba(16,30,39,${(0.96 * m).toFixed(3)})`; g.fillRect(0, 0, W, H);
      g.globalAlpha = m;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) {
        const x = MX + c * CELL + CELL / 2, y = MY + r * CELL + CELL / 2;
        g.fillStyle = 'rgba(232,223,204,0.06)'; g.fillRect(x - CELL / 2 + 6, y - CELL / 2 + 6, CELL - 12, CELL - 12);
        g.fillStyle = GRID[r][c] === 'Y' ? P.ochre : P.terra; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }

    const grain = document.createElement('canvas'); grain.width = W + 128; grain.height = H + 128;
    { const gg = grain.getContext('2d'), im = gg.createImageData(grain.width, grain.height), rq = SW.rng(SW.seed('grain'));
      for (let i = 0; i < im.data.length; i += 4) { const v = (rq() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gg.putImageData(im, 0, 0); }

    function frame(time) {
      lastT = time;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      shop(time);
      const dim = ramp(time, K.lift + 0.3, 1.6); if (dim > 0) { g.fillStyle = `rgba(12,9,6,${(0.72 * dim).toFixed(3)})`; g.fillRect(0, 0, W, H); }
      const p = page(time);
      const fd = ramp(time, K.fig, 0.5) * (1 - ramp(time, K.back, 0.6));   // the page dims under the figure card
      if (fd > 0) { g.fillStyle = `rgba(16,30,39,${(0.72 * fd).toFixed(3)})`; g.fillRect(0, 0, W, H); }
      const wb = ramp(time, K.word - 0.2, 0.4) * (1 - ramp(time, K.fig, 0.4));   // a soft dark band behind the words
      if (wb > 0) { const gb = g.createLinearGradient(0, 0, 0, 330); gb.addColorStop(0, `rgba(12,9,6,${(0.75 * wb).toFixed(3)})`); gb.addColorStop(1, 'rgba(12,9,6,0)'); g.fillStyle = gb; g.fillRect(0, 0, W, 330); }
      modernMap(time);
      outline(time, p);
      g.globalAlpha = 0.08; g.drawImage(grain, -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1;
      overlay(time);
    }

    // ---- words ---------------------------------------------------------------------------------------
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
    const shadow = '0 2px 18px rgba(8,6,4,0.85)';
    const date = box({ left: '96px', top: '80px', font: '600 64px var(--font-display)', color: '#FFF1D8', textShadow: shadow }); date.textContent = 'Massachusetts, 1812';
    const name = box({ left: '96px', bottom: '120px', font: '600 56px var(--font-text)', color: '#FFF1D8', textShadow: shadow, borderLeft: `6px solid ${P.ochre}`, paddingLeft: '22px' });
    name.textContent = 'Governor Elbridge Gerry';
    const w1 = box({ left: '50%', top: '72px', font: '700 72px var(--font-display)', color: '#FFF1D8', letterSpacing: '0.06em', textShadow: shadow });
    w1.innerHTML = `GERRY <span style="color:${P.terraLt}">+</span> SALAMANDER`;
    const w2 = box({ left: '50%', top: '72px', font: '700 84px var(--font-display)', color: '#FFE2A8', letterSpacing: '0.06em', textShadow: shadow }); w2.textContent = 'GERRY-MANDER';
    const fig = box({ left: '50%', top: '42%', font: '700 76px var(--font-text)', color: '#FFF6E4', textShadow: shadow });
    fig.innerHTML = `About half the votes <span style="color:${P.ochre}">·</span> <span style="color:${P.ochre}">29</span> of 40 seats`;
    const acc = box({ left: '50%', top: '56%', font: 'italic 500 48px var(--font-text)', color: 'rgba(255,241,216,0.85)', textShadow: shadow }); acc.textContent = 'According to History.com';
    const srcL = box({ left: '96px', bottom: '54px', font: '500 44px var(--font-text)', color: 'rgba(255,241,216,0.8)', textShadow: shadow }); srcL.textContent = 'Source: Library of Congress';
    const srcH = box({ left: '96px', bottom: '54px', font: '500 44px var(--font-text)', color: 'rgba(255,241,216,0.8)', textShadow: shadow }); srcH.textContent = 'Source: History.com';
    const vis = (e, a, b, x) => { const o = ramp(lastT, a, 0.45, out) * (1 - ramp(lastT, b - 0.45, 0.45)); e.style.opacity = o.toFixed(3); e.style.transform = (x || '') + ` translateY(${((1 - o) * 10).toFixed(1)}px)`; };
    function overlay() {
      vis(date, K.cards, K.lift);
      vis(name, K.cards + 1.4, K.lift);
      vis(w1, K.word, K.word + 1.8, 'translateX(-50%)');
      vis(w2, K.word + 1.6, K.fig, 'translateX(-50%)');
      vis(fig, K.fig + 0.3, K.back, 'translateX(-50%)');
      vis(acc, K.fig + 0.9, K.back, 'translateX(-50%)');
      vis(srcL, K.lift + 1.6, K.fig);
      vis(srcH, K.fig + 0.3, K.back);
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();

// Scene 6 (script v1, p58-p66): why it matters. The invented town of Scenes 1-2 at evening. Shot 1: street
// level in a safe Yellow district the evening before the vote; the winner's banner is already up across the
// street (plain Yellow cloth: no name, no symbol); neighbours walk under it. Shot 2 (p62): a low aerial over
// a crossroads; the packed map's lines are painted across the roads, packing ten Red voters into one
// district and cracking a group of seven Red neighbours 3 + 1 + 3. Shot 3 (p64): an empty campaign office
// at night. Shot 4 (p65): close-up, a ballot drops into the box; hold. No faces, no hands; counts asserted.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B' };
  const must = (ok, msg) => { if (!ok) throw new Error('scene s06_why: ' + msg); };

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
  const dOf = (c, r) => packOf[c + ',' + r];
  const won = PACK.map((cells) => cells.filter(([c, r]) => vote(c, r) === 'Y').length);
  must(won.join() === '0,7,6,6,6', 'the packed map: Yellow 4, Red 1');
  const G = [[4, 1], [3, 2], [4, 2], [5, 2], [5, 3], [6, 3], [5, 4]];   // the cracked neighbours (youtube-packcrack.js)
  must(G.every(([c, r]) => vote(c, r) === 'R'), 'the cracked neighbours are Red');
  must([3, 2, 1].map((d) => G.filter(([c, r]) => dOf(c, r) === d).length).join() === '3,1,3', 'cracked 3 + 1 + 3');
  const inG = (c, r) => G.some(([a, b]) => a === c && b === r);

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


  SW.SCENES.s06_why = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const END = t.end - t.start + 2.0;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = {
      known: T(61),                 // caption: result known before election day
      cross: T(62),                 // cut: the crossroads
      paint: T(63),                 // the lines are painted across the roads
      office: T(64),                // cut: the empty campaign office
      ballot: T(65),                // cut: the ballot box
      drop: T(66) + 0.6,            // the ballot drops in
    };

    // ---- the world (metres; x east, y up, z south) ---------------------------------------------------
    const BL = 32, ST = 12;
    const X = (c) => c * (BL + ST), Z = (r) => r * (BL + ST);
    const TW = X(9) + BL, TD = Z(4) + BL, CX = TW / 2, CZ = TD / 2;
    const SX = X(5) - ST / 2;                                            // the central north-south street
    const SQ = [CX - 70, TD + ST, CX + 70, TD + 90];                     // the town square, south of the town
    const SUN = norm([-0.7, 0.3, 0.42]);
    const HAZE = '#A88A8E';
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
    // the winner's banner across the central street, one crossing south of the camera's start
    const BZ = Z(3) - ST / 2, BX0 = SX - 6.5, BX1 = SX + 6.5, BY0 = 5.2, BY1 = 7.6;
    // ---- the cameras ---------------------------------------------------------------------------------
    const street = (time) => { const k = io(time / K.cross); return [SX + 3.4, 1.7, lerp(Z(3) + 44, Z(3) + 14, k), SX + 0.6, 13, Z(0) - 40]; };
    const CRX = SX, CRZ = Z(2) - ST / 2;
    const crossCam = (time) => { const k = io((time - K.cross) / (K.office - K.cross)); return [CRX + lerp(70, 52, k), lerp(70, 62, k), CRZ + lerp(130, 112, k), CRX - 30, 0, CRZ - 10]; };
    const cam = (time) => (time < K.cross ? street(time) : crossCam(time));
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
      const { coat, skin, hair, sway = 0, dark = 0, long = false, stride = 0 } = o, u = h / 100;
      g.save(); g.translate(x, y); g.rotate(sway * 0.035);
      g.lineCap = 'round'; g.strokeStyle = mix('#2E3640', P.mid, dark); g.lineWidth = 9 * u;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5 * u, -44 * u); g.lineTo(s * 6 * u + s * stride * 11 * u, -2 * u); g.stroke(); }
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
      sky.addColorStop(0, '#2C4467'); sky.addColorStop(0.55, '#6E7FA3'); sky.addColorStop(0.85, '#E7A57A'); sky.addColorStop(1, '#F0875A');
      g.fillStyle = sky; g.fillRect(0, 0, W, Math.max(0, hy + 4));
      const sunX = W * 0.12 - (C.f[0] * 900), sunY = hy - 120;   // the sun low in the west
      const sg = g.createRadialGradient(sunX, sunY, 10, sunX, sunY, 620); sg.addColorStop(0, 'rgba(255,220,180,0.6)'); sg.addColorStop(0.15, 'rgba(255,200,150,0.3)'); sg.addColorStop(1, 'rgba(255,220,160,0)');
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
    function washes(time) {   // the packed district (dark Red) and the cracked neighbours (light Red), as the lines go down
      const k = ramp(time, K.paint + 1.6, 0.8); if (k <= 0) return;
      for (const [c, r] of PACK[0]) poly([[X(c), 0.05, Z(r)], [X(c) + BL, 0.05, Z(r)], [X(c) + BL, 0.05, Z(r) + BL], [X(c), 0.05, Z(r) + BL]], `rgba(200,92,67,${(0.5 * k).toFixed(3)})`);
      const pulse = 0.45 + 0.15 * Math.sin(time * 3);
      for (const [c, r] of G) {
        poly([[X(c), 0.05, Z(r)], [X(c) + BL, 0.05, Z(r)], [X(c) + BL, 0.05, Z(r) + BL], [X(c), 0.05, Z(r) + BL]], `rgba(255,170,140,${(Math.min(1, pulse + 0.3) * k).toFixed(3)})`);
        const e = 1.4; for (const q4 of [[[X(c), 0.06, Z(r)], [X(c) + BL, 0.06, Z(r)], [X(c) + BL, 0.06, Z(r) + e], [X(c), 0.06, Z(r) + e]], [[X(c), 0.06, Z(r) + BL - e], [X(c) + BL, 0.06, Z(r) + BL - e], [X(c) + BL, 0.06, Z(r) + BL], [X(c), 0.06, Z(r) + BL]],
          [[X(c), 0.06, Z(r)], [X(c) + e, 0.06, Z(r)], [X(c) + e, 0.06, Z(r) + BL], [X(c), 0.06, Z(r) + BL]], [[X(c) + BL - e, 0.06, Z(r)], [X(c) + BL, 0.06, Z(r)], [X(c) + BL, 0.06, Z(r) + BL], [X(c) + BL - e, 0.06, Z(r) + BL]]]) poly(q4, `rgba(255,236,214,${(0.9 * k).toFixed(3)})`);
      }
    }
    // neighbours: the voters of the central street's lots walk along the pavement in the first shot
    const walker = (L) => (L.c === 4 || L.c === 5) && L.r >= 2;
    function spot(L, time) {
      if (time >= K.cross || !walker(L)) return [L.person[0], L.person[1], 0];
      const x = L.c === 4 ? X(4) + BL + 0.8 : X(5) - 0.8, dir = (L.r + L.c) % 2 ? -1 : 1, z = L.person[1] + dir * (time * 1.15 - 14);
      return [x, z, Math.sin((time * 1.15 + L.ph) * 2.6)];
    }
    function voter(L, time) {
      const [x, z, st] = spot(L, time), c = toCam([x, 0, z]); if (c[2] < NEAR) return;
      const s = proj(c), hm = lerp(1.75, 6.5, clamp((C.p[1] - 2) / 120));
      const hpx = (hm / c[2]) * F; if (hpx < 3) return;
      const coat = L.v === 'Y' ? P.ochre : P.terra;
      g.fillStyle = 'rgba(30,30,60,0.28)'; g.beginPath(); g.ellipse(s[0] + hpx * 0.12, s[1], hpx * 0.2, hpx * 0.05, 0, 0, 7); g.fill();
      person(s[0], s[1], hpx, { coat, skin: L.skin, hair: L.hair, sway: Math.sin(time * 1.2 + L.ph), long: L.long, stride: st });
    }
    function banner(time) {   // plain Yellow cloth on two poles, sagging a little, moving in the evening air
      for (const x of [BX0, BX1]) poly([[x - 0.15, 0, BZ], [x + 0.15, 0, BZ], [x + 0.15, BY1 + 0.6, BZ], [x - 0.15, BY1 + 0.6, BZ]], fog('#4A4038', [x, 0, BZ]));
      const n = 14, wv = (i) => Math.sin(time * 1.6 + i * 0.7) * 0.18, sag = (i) => Math.sin((i / n) * Math.PI) * 0.45;
      for (let i = 0; i < n; i++) {
        const xa = lerp(BX0, BX1, i / n), xb = lerp(BX0, BX1, (i + 1) / n);
        const q4 = [[xa, BY0 - sag(i), BZ + wv(i)], [xb, BY0 - sag(i + 1), BZ + wv(i + 1)], [xb, BY1 - sag(i + 1) * 0.6, BZ + wv(i + 1)], [xa, BY1 - sag(i) * 0.6, BZ + wv(i)]];
        poly(q4, fog(mix(P.ochre, i % 2 ? '#F1D27A' : '#C39A44', 0.25 + 0.2 * Math.sin(time * 1.6 + i * 0.7)), [xa, BY0, BZ]));
      }
      poly([[BX0, BY1 + 0.1, BZ], [BX1, BY1 + 0.1, BZ], [BX1, BY1 + 0.2, BZ], [BX0, BY1 + 0.2, BZ]], '#2E2A30');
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
    function lampPost(x, z, time) {   // a street lamp, lit for the evening
      poly([[x - 0.12, 0, z], [x + 0.12, 0, z], [x + 0.12, 5.5, z], [x - 0.12, 5.5, z]], fog('#2E3036', [x, 0, z]));
      const c = toCam([x, 5.6, z]); if (c[2] < NEAR) return; const s = proj(c), r = Math.min(46, (3.2 / c[2]) * F);
      g.globalCompositeOperation = 'lighter';
      const gl = g.createRadialGradient(s[0], s[1], 0, s[0], s[1], r * 1.1); gl.addColorStop(0, 'rgba(255,214,150,0.4)'); gl.addColorStop(1, 'rgba(255,214,150,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(s[0], s[1], r * 1.1, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#FFE7B8'; g.beginPath(); g.arc(s[0], s[1], Math.max(1.5, r * 0.18), 0, 7); g.fill();
    }
    const LAMPS = []; for (let r = 0; r < ROWS; r++) { LAMPS.push([X(4) + BL + 1.2, Z(r) + BL * 0.5]); LAMPS.push([X(5) - 1.2, Z(r) + BL * 0.1]); }

    const grain = document.createElement('canvas'); grain.width = W + 128; grain.height = H + 128;
    { const gg = grain.getContext('2d'), im = gg.createImageData(grain.width, grain.height), rq = SW.rng(SW.seed('grain'));
      for (let i = 0; i < im.data.length; i += 4) { const v = (rq() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gg.putImageData(im, 0, 0); }
    // ---- shot 3: the empty campaign office at night (2D) ---------------------------------------------
    function office(time) {
      const k = io((time - K.office) / (K.ballot - K.office)), s = 1 + 0.06 * k;
      g.setTransform(s, 0, 0, s, (1 - s) * 980, (1 - s) * 560);
      const wall = g.createLinearGradient(0, 0, 0, 820); wall.addColorStop(0, '#3E4A4E'); wall.addColorStop(1, '#2C3538'); g.fillStyle = wall; g.fillRect(-60, -60, W + 120, 900);
      // the shop window: the dark street outside, a lamp, the town's lit windows
      g.fillStyle = '#16222E'; g.fillRect(120, 170, 620, 520);
      g.fillStyle = 'rgba(244,201,107,0.5)'; for (const [x, y] of [[180, 470], [260, 480], [420, 460], [560, 476], [650, 468]]) g.fillRect(x, y, 18, 22);
      g.fillStyle = '#1F2A36'; for (const [x, w, h] of [[130, 150, 150], [300, 110, 190], [430, 170, 130], [620, 110, 170]]) g.fillRect(x, 690 - h, w, h);
      g.fillStyle = 'rgba(244,201,107,0.55)'; for (const [x, y] of [[170, 600], [210, 600], [330, 560], [470, 610], [520, 610], [650, 580]]) g.fillRect(x, y, 16, 20);
      g.fillStyle = '#2B2F35'; g.fillRect(560, 300, 8, 390); const lg = g.createRadialGradient(564, 300, 0, 564, 300, 90); lg.addColorStop(0, 'rgba(255,214,150,0.7)'); lg.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = lg; g.fillRect(470, 210, 190, 190);
      g.strokeStyle = '#1A1E22'; g.lineWidth = 16; g.strokeRect(120, 170, 620, 520); g.lineWidth = 8; g.beginPath(); g.moveTo(430, 170); g.lineTo(430, 690); g.stroke();
      // a plain Yellow poster in the window, seen from behind (no words)
      g.fillStyle = 'rgba(209,169,87,0.85)'; g.fillRect(170, 230, 200, 140); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(170, 360, 200, 10);
      // the cork board with the town map pinned up
      g.fillStyle = '#8A6A48'; g.fillRect(900, 170, 520, 320); g.fillStyle = '#E8DFCC'; g.fillRect(940, 205, 440, 250);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { g.fillStyle = vote(c, r) === 'Y' ? P.ochre : P.terra; g.beginPath(); g.arc(976 + c * 41, 240 + r * 45, 8, 0, 7); g.fill(); }
      g.fillStyle = '#C85C43'; for (const [x, y] of [[944, 210], [1374, 210], [944, 448], [1374, 448]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
      // a wall clock
      g.fillStyle = '#E8DFCC'; g.beginPath(); g.arc(1620, 230, 62, 0, 7); g.fill(); g.strokeStyle = '#1A1E22'; g.lineWidth = 6; g.stroke();
      g.lineWidth = 5; g.beginPath(); g.moveTo(1620, 230); g.lineTo(1620 + 30 * Math.cos(-0.9), 230 + 30 * Math.sin(-0.9)); g.moveTo(1620, 230); g.lineTo(1620 + 46 * Math.cos(time * 0.05 - 1.6), 230 + 46 * Math.sin(time * 0.05 - 1.6)); g.stroke();
      // the floor
      const fl = g.createLinearGradient(0, 820, 0, 1140); fl.addColorStop(0, '#4A4038'); fl.addColorStop(1, '#2A241F'); g.fillStyle = fl; g.fillRect(-60, 820, W + 120, 340);
      // the desk: leaflets stacked and untouched, a phone, clipboards for knocking on doors, unused
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(1050, 1010, 520, 40, 0, 0, 7); g.fill();
      g.fillStyle = '#6B4A30'; g.fillRect(560, 700, 980, 46); g.fillStyle = '#4E3522'; g.fillRect(560, 746, 980, 22);
      g.fillStyle = '#3A281A'; g.fillRect(590, 768, 36, 240); g.fillRect(1474, 768, 36, 240);
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#E8DFCC' : '#DCCFB2'; g.fillRect(640 + i * 6, 640 - i * 2, 200, 60 + i * 2); }
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#D1A957' : '#C39A44'; g.fillRect(900, 696 - i * 7, 230, 7); }
      g.fillStyle = '#1E2226'; g.fillRect(1250, 660, 120, 40); g.fillRect(1268, 640, 84, 24);
      for (let i = 0; i < 3; i++) { g.save(); g.translate(1400 + i * 18, 640); g.rotate(-0.18 + i * 0.06); g.fillStyle = '#7A5A3A'; g.fillRect(0, 0, 90, 120); g.fillStyle = '#F4EEDF'; g.fillRect(8, 14, 74, 96); g.restore(); }
      // empty folding chairs
      const chair = (x, y, s2) => { g.save(); g.translate(x, y); g.scale(s2, s2); g.strokeStyle = '#2A2E33'; g.lineWidth = 9; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(-10, 150); g.moveTo(80, 0); g.lineTo(90, 150); g.moveTo(-6, 70); g.lineTo(86, 70); g.moveTo(0, 0); g.lineTo(80, 0); g.moveTo(0, -90); g.lineTo(0, 0); g.moveTo(80, -90); g.lineTo(80, 0); g.stroke();
        g.fillStyle = '#5A6068'; g.fillRect(-4, -90, 88, 40); g.fillRect(-8, 60, 96, 16); g.restore(); };
      chair(240, 860, 1); chair(400, 870, 1.02); chair(1640, 850, 1.05);
      // the light: one hanging lamp, a warm pool, the rest in shadow
      g.strokeStyle = '#1A1E22'; g.lineWidth = 3; g.beginPath(); g.moveTo(1520, -60); g.lineTo(1520, 470); g.stroke();
      g.fillStyle = '#2E3A34'; g.beginPath(); g.moveTo(1460, 520); g.lineTo(1580, 520); g.lineTo(1550, 470); g.lineTo(1490, 470); g.closePath(); g.fill();
      g.fillStyle = '#FFE7B8'; g.beginPath(); g.ellipse(1520, 522, 40, 7, 0, 0, 7); g.fill();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'lighter';
      const pool = g.createRadialGradient(1300, 600, 40, 1200, 660, 780); pool.addColorStop(0, 'rgba(255,206,140,0.3)'); pool.addColorStop(1, 'rgba(255,206,140,0)'); g.fillStyle = pool; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      const dk = g.createRadialGradient(1200, 600, 380, 1000, 540, 1250); dk.addColorStop(0, 'rgba(8,12,16,0)'); dk.addColorStop(1, 'rgba(8,12,16,0.82)'); g.fillStyle = dk; g.fillRect(0, 0, W, H);
    }
    // ---- shot 4: close-up, a ballot drops into the box (2D) -------------------------------------------
    function ballotShot(time) {
      const k = io((time - K.ballot) / (END - K.ballot)), s = 1 + 0.05 * k;
      g.setTransform(s, 0, 0, s, (1 - s) * 960, (1 - s) * 620);
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1A2A36'); bg.addColorStop(1, '#0E1820'); g.fillStyle = bg; g.fillRect(-60, -60, W + 120, H + 120);
      const bx0 = 560, bx1 = 1360, top = 560;
      // the box's top, in slight perspective, with the slot
      g.fillStyle = '#2E5068'; g.beginPath(); g.moveTo(bx0, top); g.lineTo(bx1, top); g.lineTo(bx1 - 70, top - 110); g.lineTo(bx0 + 70, top - 110); g.closePath(); g.fill();
      g.fillStyle = '#0A1218'; g.beginPath(); g.moveTo(800, top - 62); g.lineTo(1120, top - 62); g.lineTo(1112, top - 44); g.lineTo(808, top - 44); g.closePath(); g.fill();
      // the ballot: folded paper, coming down from above, slowing, then sliding into the slot
      const d = (time - K.drop), y = d < 0 ? lerp(-420, top - 300, io((time - K.ballot - 0.3) / 1.8)) + Math.sin(time * 1.4) * 4 : top - 300 + 300 * io(d / 0.7);
      g.save(); g.beginPath(); g.rect(-60, -60, W + 120, top - 53 + 60); g.clip();
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(842 + 10, y + 12, 240, 300);
      g.fillStyle = '#F4EEDF'; g.fillRect(840, y, 240, 300); g.fillStyle = '#E3DAC4'; g.fillRect(840, y + 150, 240, 150);
      g.strokeStyle = 'rgba(60,60,60,0.35)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(868, y + 40 + i * 26); g.lineTo(1050, y + 40 + i * 26); g.stroke(); }
      g.restore();
      // the front of the box
      const fr = g.createLinearGradient(bx0, 0, bx1, 0); fr.addColorStop(0, '#3B6280'); fr.addColorStop(1, '#22405A'); g.fillStyle = fr; g.fillRect(bx0, top, bx1 - bx0, 620);
      g.fillStyle = '#E8DFCC'; g.fillRect(800, top + 120, 320, 140);
      g.fillStyle = 'rgba(16,30,39,0.75)'; g.beginPath(); g.moveTo(900, top + 160); g.lineTo(1020, top + 160); g.lineTo(1020, top + 220); g.lineTo(900, top + 220); g.closePath(); g.fill();
      g.strokeStyle = '#E8DFCC'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(930, top + 190); g.lineTo(952, top + 208); g.lineTo(990, top + 170); g.stroke();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'lighter';
      const lp = g.createRadialGradient(960, 360, 30, 960, 460, 900); lp.addColorStop(0, 'rgba(255,214,150,0.22)'); lp.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = lp; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      const dk = g.createRadialGradient(960, 520, 360, 960, 540, 1150); dk.addColorStop(0, 'rgba(6,10,14,0)'); dk.addColorStop(1, 'rgba(6,10,14,0.8)'); g.fillStyle = dk; g.fillRect(0, 0, W, H);
    }

    function town(time) {
      setCam(time);
      drawSky(time);
      drawGround(time);
      for (const L of LOTS) {
        const x0 = X(L.c), z0 = Z(L.r);
        poly([[x0, 0.03, z0], [x0 + BL, 0.03, z0], [x0 + BL, 0.03, z0 + BL], [x0, 0.03, z0 + BL]], fog((L.c + L.r) % 2 ? '#93B56E' : '#89AE62', [x0, 0, z0]));
        poly([[x0 + 2, 0.04, z0 + BL - 4], [x0 + BL - 2, 0.04, z0 + BL - 4], [x0 + BL - 2, 0.04, z0 + BL - 2.5], [x0 + 2, 0.04, z0 + BL - 2.5]], fog('#D9CFBC', [x0, 0, z0]));
      }
      washes(time);
      for (const L of LOTS) {
        const [x0, x1, z0, z1, h, rh] = L.box, zm = (z0 + z1) / 2, k = -1 / SUN[1];
        const pts = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]];
        for (const p of [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [x0, h + rh, zm], [x1, h + rh, zm]]) pts.push([p[0] + SUN[0] * p[1] * k, 0, p[2] + SUN[2] * p[1] * k]);
        pts.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
        const cr = (o, a, b) => (a[0] - o[0]) * (b[2] - o[2]) - (a[2] - o[2]) * (b[0] - o[0]), lo = [], hi = [];
        for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (const p of pts.slice().reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
        poly(lo.slice(0, -1).concat(hi.slice(0, -1)).map((p) => [p[0], 0.05, p[2]]), 'rgba(40,40,80,0.32)');
      }
      if (time >= K.cross) { const lk = EDGES.map((e, i) => ramp(time, K.paint + (i / EDGES.length) * 1.6, 0.5, out)); EDGES.forEach((e, i) => { if (lk[i] > 0) lineSeg(e, lk[i]); }); }
      const objs = [];
      for (const L of LOTS) {
        const [x0, x1, z0, z1] = L.box; objs.push({ d: toCam([(x0 + x1) / 2, 4, (z0 + z1) / 2])[2], f: () => house(L, time) });
        if (L.tree) objs.push({ d: toCam([L.tree[0], 4, L.tree[1]])[2], f: () => tree(L.tree, 0) });
        const sp = spot(L, time); objs.push({ d: toCam([sp[0], 1, sp[1]])[2], f: () => voter(L, time) });
      }
      for (const [x, z] of LAMPS) objs.push({ d: toCam([x, 3, z])[2], f: () => lampPost(x, z, time) });
      if (time < K.cross) objs.push({ d: toCam([SX, BY0, BZ])[2], f: () => banner(time) });
      for (const tr of TREES) { const c = toCam([tr[0], 4, tr[1]]); if (c[2] > NEAR && Math.abs(c[0] / c[2]) < 1.2) objs.push({ d: c[2], f: () => tree(tr, 0) }); }
      objs.sort((a, b) => b.d - a.d).forEach((o) => { if (o.d > NEAR) o.f(); });
      // evening: a cool wash over everything, warm at the horizon side
      g.fillStyle = 'rgba(40,46,96,0.2)'; g.fillRect(0, 0, W, H);
      const lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(255,170,110,0.14)'); lg.addColorStop(0.6, 'rgba(255,170,110,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.1); vg.addColorStop(0, 'rgba(16,30,39,0)'); vg.addColorStop(1, 'rgba(16,30,39,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    }

    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      if (time >= K.ballot) ballotShot(time); else if (time >= K.office) office(time); else town(time);
      g.globalAlpha = 0.07; g.drawImage(grain, -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1;
      overlay(time);
    }

    // ---- words: one short label per shot, a source line --------------------------------------------
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
    const lab = { left: '96px', top: '80px', font: '600 60px var(--font-text)', color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.8)' };
    const known = box(lab); known.textContent = 'Result known before election day';
    const pc = box(lab); const sq = (c) => `<span style="display:inline-block;width:0.55em;height:0.55em;border-radius:3px;background:${c};margin-right:0.3em;vertical-align:0.05em"></span>`;
    pc.innerHTML = `${sq(P.terra)}Packed <span style="opacity:.6">·</span> ${sq(P.terraLt)}Cracked`;
    const src = box({ left: '96px', bottom: '54px', font: '500 44px var(--font-text)', color: 'rgba(255,248,234,0.82)', textShadow: '0 2px 12px rgba(16,30,39,0.8)' }); src.textContent = 'Source: Brennan Center for Justice';
    const show = (e, time, a, b) => { e.style.opacity = (ramp(time, a, 0.45, out) * (1 - ramp(time, b - 0.45, 0.45))).toFixed(3); };
    function overlay(time) {
      show(known, time, K.known, K.cross); show(src, time, K.known + 0.4, K.cross);
      show(pc, time, K.paint + 1.8, K.office);
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();

// Scene 7 (script v1, p67-p77): can it be stopped? A public hearing room: an independent commission at a
// long table, draft maps on the wall, residents queuing at a microphone (faceless). A draft map close up
// takes three rule stamps. A generic courthouse at a low angle (no real building) for the two court
// captions. Then a river town seen from above: a district boundary bends with the river, an odd shape for
// a good reason; the lines hold. No faces anywhere.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B', teal: '#3F7E86' };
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

  SW.SCENES.s07_stop = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const END = t.end - t.start + 1.5;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = { comm: T(69), stamps: T(70), mic: T(71), court: T(72), y2019: T(73), river: T(74), goal: T(76), lines: T(77) };
    function person(x, y, h, o) {
      const { coat, skin, hair, sway = 0, dark = 0, long = false, back = false } = o, u = h / 100;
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
      g.fillStyle = mix(hair, P.mid, dark); g.beginPath(); if (back) g.ellipse(0, -91 * u, 10 * u, 10.5 * u, 0, 0, 7); else g.ellipse(0, -95 * u, 10 * u, 6.5 * u, 0, Math.PI, 2 * Math.PI); g.fill();
      g.restore();
    }
    const SKIN = ['#8A5A3C', '#C68B63', '#E1B48F', '#6B4430', '#B57A55', '#D9A27C'], HAIR = ['#2A211C', '#4A3326', '#191512', '#6B4A2F', '#3A3A3A'];
    const COATS = ['#5E7C99', '#7A6A5A', '#4E6A60', '#8A7F70', '#6A5C78', '#4F5B66'];
    const grain = document.createElement('canvas'); grain.width = W + 128; grain.height = H + 128;
    { const gg = grain.getContext('2d'), im = gg.createImageData(grain.width, grain.height), rq = SW.rng(SW.seed('grain'));
      for (let i = 0; i < im.data.length; i += 4) { const v = (rq() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gg.putImageData(im, 0, 0); }
    const grainOn = (time, a = 0.07) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(grain, -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1; };
    const vignette = (a = 0.6, cx = W / 2, cy = H / 2) => { g.setTransform(1, 0, 0, 1, 0, 0); const v = g.createRadialGradient(cx, cy, H * 0.4, W / 2, H / 2, H * 1.1); v.addColorStop(0, 'rgba(8,12,16,0)'); v.addColorStop(1, `rgba(8,12,16,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H); };
    const glow = (x, y, r, rgba) => { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; };
    const push = (k, s, cx, cy) => { const z = 1 + s * k; g.setTransform(z, 0, 0, z, cx - cx * z, cy - cy * z); };
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
    const SHADOW = '0 2px 18px rgba(8,12,16,0.85)';
    const label = (css) => box(Object.assign({ left: '96px', top: '80px', font: '600 60px var(--font-text)', color: '#FFF8EA', textShadow: SHADOW }, css || {}));
    const source = (text) => { const e = box({ left: '96px', bottom: '54px', font: '500 44px var(--font-text)', color: 'rgba(255,248,234,0.82)', textShadow: SHADOW }); e.textContent = text; return e; };
    const show = (e, time, a, b, tf) => { const o = ramp(time, a, 0.45, out) * (1 - ramp(time, b - 0.45, 0.45)); e.style.opacity = o.toFixed(3); e.style.transform = (tf || '') + ` translateY(${((1 - o) * 10).toFixed(1)}px)`; return o; };
    const rr = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
    const townMap = (x, y, cell, lines, alpha = 1) => {   // the episode's 50 voters on a sheet; lines: 'rows' or 'none'
      const GRID = ['RYYYYRRRYY', 'YYYYRYYRRR', 'YRYRRRYRRR', 'YRRYYRRRRR', 'YYRYYRYYYR'];
      g.globalAlpha = alpha;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) { g.fillStyle = '#DCD2BA'; g.fillRect(x + c * cell + cell * 0.08, y + r * cell + cell * 0.08, cell * 0.84, cell * 0.84);
        g.fillStyle = GRID[r][c] === 'Y' ? P.ochre : P.terra; g.beginPath(); g.arc(x + (c + 0.5) * cell, y + (r + 0.5) * cell, cell * 0.16, 0, 7); g.fill(); }
      if (lines === 'rows') { g.strokeStyle = '#2E3640'; g.lineWidth = Math.max(2, cell * 0.06); for (let r = 0; r <= 5; r++) { g.beginPath(); g.moveTo(x, y + r * cell); g.lineTo(x + 10 * cell, y + r * cell); g.stroke(); } g.strokeRect(x, y, 10 * cell, 5 * cell); }
      g.globalAlpha = 1;
    };

    const q = SW.rng(SW.seed('s07-room'));
    const COMM = [0, 1, 2, 3, 4].map((i) => ({ x: 610 + i * 175, skin: SKIN[(q() * 6) | 0], hair: HAIR[(q() * 5) | 0], coat: COATS[i % COATS.length], ph: q() * 6 }));
    const QUEUE = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 1260 + i * 110 + q() * 20, y: 1000 + i * 14, skin: SKIN[(q() * 6) | 0], hair: HAIR[(q() * 5) | 0], coat: COATS[(i + 2) % COATS.length], long: q() < 0.4, ph: q() * 6 }));
    const SEATS = Array.from({ length: 9 }, (_, i) => ({ x: 170 + (i % 5) * 150 + ((i / 5) | 0) * 70, y: 960 + ((i / 5) | 0) * 80, skin: SKIN[(q() * 6) | 0], hair: HAIR[(q() * 5) | 0], coat: COATS[(i + 4) % COATS.length], ph: q() * 6 }));

    // ---- shot 1: the hearing room -------------------------------------------------------------------
    function room(time, alt) {
      const k = io(time / K.court);
      push(k, 0.08, alt ? 1300 : 960, 520);
      if (alt) g.transform(1, 0, 0, 1, -120, 0);
      const wall = g.createLinearGradient(0, 0, 0, 700); wall.addColorStop(0, '#5B4632'); wall.addColorStop(1, '#3E2F22'); g.fillStyle = wall; g.fillRect(-200, -100, W + 400, 820);
      g.fillStyle = 'rgba(0,0,0,0.14)'; for (let x = -200; x < W + 200; x += 160) g.fillRect(x, -100, 6, 820);   // panelling
      g.fillStyle = '#2E2318'; g.fillRect(-200, 690, W + 400, 30);
      // the draft maps pinned on the wall
      for (const [x, y] of [[180, 170], [1460, 170]]) { rr(x - 14, y - 14, 328, 188, 6, '#8A6A48'); g.fillStyle = '#E8DFCC'; g.fillRect(x, y, 300, 160); townMap(x + 20, y + 20, 26, 'rows'); }
      // a seal-like plain disc above the table (no emblem) and a clock
      g.fillStyle = '#C9A15A'; g.beginPath(); g.arc(960, 150, 62, 0, 7); g.fill(); g.strokeStyle = '#7A5A2E'; g.lineWidth = 6; g.stroke();
      g.strokeStyle = 'rgba(122,90,46,0.7)'; g.lineWidth = 3; g.beginPath(); g.arc(960, 150, 44, 0, 7); g.stroke();
      // the floor
      const fl = g.createLinearGradient(0, 720, 0, 1160); fl.addColorStop(0, '#5A4636'); fl.addColorStop(1, '#2E241C'); g.fillStyle = fl; g.fillRect(-200, 720, W + 400, 500);
      // the commission, seated behind the long table
      for (const m of COMM) person(m.x, 640, 300, { coat: m.coat, skin: m.skin, hair: m.hair, sway: Math.sin(time * 0.8 + m.ph) * 0.4 });
      const tb = g.createLinearGradient(0, 560, 0, 700); tb.addColorStop(0, '#6B4A30'); tb.addColorStop(1, '#4A3220'); g.fillStyle = tb; g.fillRect(470, 560, 980, 150);
      g.fillStyle = '#7E5A3A'; g.fillRect(450, 548, 1020, 20);
      for (const m of COMM) { rr(m.x - 46, 516, 92, 34, 4, '#E8DFCC'); g.fillStyle = 'rgba(40,40,40,0.4)'; g.fillRect(m.x - 30, 530, 60, 5); }   // blank name plates
      for (const m of COMM) { g.fillStyle = '#F4EEDF'; g.fillRect(m.x - 30, 540, 60, 10); }
      // the public: seated rows on the left, a queue to the microphone on the right (all seen from behind)
      for (const s of SEATS) person(s.x, s.y, 330, { coat: s.coat, skin: s.skin, hair: s.hair, back: true, sway: Math.sin(time * 0.7 + s.ph) * 0.3 });
      g.strokeStyle = '#1E1E22'; g.lineWidth = 8; g.beginPath(); g.moveTo(1150, 1100); g.lineTo(1150, 840); g.lineTo(1132, 790); g.stroke();
      g.fillStyle = '#1E1E22'; g.beginPath(); g.ellipse(1128, 782, 12, 18, -0.4, 0, 7); g.fill();
      for (const r of QUEUE) person(r.x, r.y, 400, { coat: r.coat, skin: r.skin, hair: r.hair, back: true, long: r.long, sway: Math.sin(time * 0.9 + r.ph) * 0.4 });
      g.setTransform(1, 0, 0, 1, 0, 0);
      glow(960, 360, 900, 'rgba(255,206,150,0.16)');
      vignette(0.55);
    }
    // ---- the draft map close up: three rule stamps ---------------------------------------------------
    function draft(time) {
      const k = io((time - K.stamps) / (K.mic - K.stamps));
      push(k, 0.05, 960, 540);
      g.fillStyle = '#7A5A3C'; g.fillRect(-100, -100, W + 200, H + 200);
      g.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 400; i++) { const x = (i * 97) % W, y = (i * 61) % H; g.fillRect(x, y, 3, 3); }   // cork
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(286, 206, 1360, 700);
      g.fillStyle = '#ECE2CB'; g.fillRect(270, 190, 1360, 700);
      townMap(370, 270, 116, 'rows');
      for (const [x, y] of [[282, 202], [1618, 202], [282, 878], [1618, 878]]) { g.fillStyle = P.terra; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
      g.setTransform(1, 0, 0, 1, 0, 0);
      vignette(0.5);
    }
    // ---- the courthouse, low and wide (generic) -----------------------------------------------------
    function court(time) {
      const k = io((time - K.court) / (K.river - K.court));
      push(k, 0.06, 960, 700);
      const sky = g.createLinearGradient(0, 0, 0, 760); sky.addColorStop(0, '#7FA3C4'); sky.addColorStop(1, '#E8DCC4'); g.fillStyle = sky; g.fillRect(-100, -100, W + 200, 900);
      g.fillStyle = 'rgba(255,250,240,0.7)'; for (const [x, y, s] of [[300, 180, 1], [1500, 130, 1.3], [1000, 90, 0.8]]) { const dx = (time * 6) % 2400; for (const [a, b, r] of [[0, 0, 60], [55, 8, 46], [-55, 10, 44]]) { g.beginPath(); g.ellipse(x + a * s + dx * 0.1, y + b * s, r * s * 1.6, r * s * 0.6, 0, 0, 7); g.fill(); } }
      const st = '#E4DCCB', sh = '#B9AE98', ink = '#4A4540';
      // steps
      for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? st : '#D8CFBC'; g.fillRect(360 - i * 40, 760 + i * 30, 1200 + i * 80, 30); }
      g.fillStyle = '#9A9080'; g.fillRect(-100, 970, W + 200, 200);
      // podium, columns, entablature, pediment
      g.fillStyle = st; g.fillRect(420, 700, 1080, 60);
      g.fillStyle = sh; g.fillRect(470, 380, 980, 320);
      for (let i = 0; i < 8; i++) { const x = 500 + i * 132; const cg = g.createLinearGradient(x, 0, x + 70, 0); cg.addColorStop(0, '#F2ECDF'); cg.addColorStop(0.6, '#DDD3BF'); cg.addColorStop(1, '#A89C86'); g.fillStyle = cg; g.fillRect(x, 400, 70, 300);
        g.fillStyle = st; g.fillRect(x - 10, 384, 90, 18); g.fillRect(x - 10, 690, 90, 14);
        g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let f = 1; f < 5; f++) { g.beginPath(); g.moveTo(x + f * 14, 404); g.lineTo(x + f * 14, 688); g.stroke(); } }
      g.fillStyle = st; g.fillRect(440, 330, 1040, 56); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(440, 376, 1040, 10);
      g.fillStyle = st; g.beginPath(); g.moveTo(420, 330); g.lineTo(960, 170); g.lineTo(1500, 330); g.closePath(); g.fill();
      g.strokeStyle = ink; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(74,69,64,0.5)'; g.beginPath(); g.moveTo(500, 316); g.lineTo(960, 196); g.lineTo(1420, 316); g.closePath(); g.stroke();
      g.setTransform(1, 0, 0, 1, 0, 0);
      const sun = g.createLinearGradient(0, 0, W, 0); sun.addColorStop(0, 'rgba(255,230,190,0.18)'); sun.addColorStop(0.5, 'rgba(255,230,190,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H);
      vignette(0.45);
    }
    // ---- the river town from above: a boundary that follows the river ---------------------------------
    const RIV = (y) => 980 + Math.sin(y / 170) * 150 + Math.sin(y / 61 + 1) * 40;   // the river's centre line, x for each y
    const rq = SW.rng(SW.seed('s07-river'));
    const HOMES = Array.from({ length: 260 }, () => [140 + rq() * 1640, 60 + rq() * 960, rq()]).filter(([x, y]) => Math.abs(x - RIV(y)) > 60);
    function river(time) {
      const k = io((time - K.river) / (END - K.river));
      push(k, -0.08, 960, 540);
      g.fillStyle = '#E3D8BE'; g.fillRect(-200, -200, W + 400, H + 400);
      g.fillStyle = 'rgba(160,190,120,0.35)'; for (const [x, y, w, h] of [[120, 80, 420, 300], [1420, 640, 380, 360], [200, 700, 360, 300]]) rr(x, y, w, h, 40, 'rgba(160,190,120,0.35)');
      // the river
      g.strokeStyle = '#7FB0B8'; g.lineWidth = 70; g.lineCap = 'round'; g.beginPath(); for (let y = -200; y <= H + 200; y += 10) (y === -200 ? g.moveTo : g.lineTo).call(g, RIV(y), y); g.stroke();
      g.strokeStyle = '#A8CDD2'; g.lineWidth = 34; g.stroke();
      // roads and homes
      g.strokeStyle = 'rgba(120,110,100,0.5)'; g.lineWidth = 8; for (const y of [260, 560, 860]) { g.beginPath(); g.moveTo(-200, y); g.lineTo(W + 200, y + 30); g.stroke(); }
      for (const [x, y, v] of HOMES) { g.fillStyle = v < 0.5 ? '#9C8A74' : '#A89A86'; g.fillRect(x - 9, y - 7, 18, 14); }
      // people as dots: neutral, they appear as the goal is spoken
      const pd = ramp(time, K.goal, 1.2, out);
      if (pd > 0) for (const [x, y, v] of HOMES) { g.fillStyle = `rgba(16,30,39,${(0.75 * pd).toFixed(3)})`; g.beginPath(); g.arc(x, y - 14, 5, 0, 7); g.fill(); }
      // three districts, tinted in neutral tones once the lines are down: west of the river; east, north and south of the road
      const wk = ramp(time, K.river + 3.2, 1.0) * 0.26;
      if (wk > 0) {
        const edge = []; for (let y = -200; y <= H + 200; y += 10) edge.push([RIV(y) + 52, y]);
        const roadY = (x) => 556 + (x + 100) * 30 / (W + 400);
        g.fillStyle = `rgba(110,150,196,${wk.toFixed(3)})`; g.beginPath(); edge.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, p[0], p[1])); g.lineTo(-200, H + 200); g.lineTo(-200, -200); g.closePath(); g.fill();
        const top = edge.filter(([x, y]) => y <= roadY(x)), bot = edge.filter(([x, y]) => y >= roadY(x));
        g.fillStyle = `rgba(206,178,110,${wk.toFixed(3)})`; g.beginPath(); top.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, p[0], p[1])); g.lineTo(W + 200, roadY(W + 200)); g.lineTo(W + 200, -200); g.closePath(); g.fill();
        g.fillStyle = `rgba(170,140,196,${wk.toFixed(3)})`; g.beginPath(); bot.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, p[0], p[1])); g.lineTo(W + 200, H + 200); g.lineTo(W + 200, roadY(W + 200)); g.closePath(); g.fill();
      }
      // the district boundaries: one follows the river; one runs along the middle road (east of the river only)
      const dk = ramp(time, K.river + 0.6, 2.0, (x) => clamp(x)), gl = 0.4 + 0.6 * ramp(time, K.lines, 0.8, out);
      const path = () => { g.beginPath(); const n = Math.round(dk * 160); for (let i = 0; i <= n; i++) { const y = -100 + i * ((H + 200) / 160); (i ? g.lineTo : g.moveTo).call(g, RIV(y) + 52, y); } };
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = 'rgba(16,30,39,0.85)'; g.lineWidth = 14; path(); g.stroke();
      g.shadowColor = `rgba(255,214,150,${gl.toFixed(3)})`; g.shadowBlur = 24; g.strokeStyle = '#FFF6DA'; g.lineWidth = 7; path(); g.stroke(); g.shadowBlur = 0;
      const d2 = ramp(time, K.river + 2.2, 1.2, (x) => clamp(x));
      if (d2 > 0) { const x0 = RIV(560) + 52, xe = lerp(x0, W + 100, d2), ry = (x) => 556 + (x + 100) * 30 / (W + 400); g.strokeStyle = 'rgba(16,30,39,0.85)'; g.lineWidth = 14; g.beginPath(); g.moveTo(x0, ry(x0)); g.lineTo(xe, ry(xe)); g.stroke();
        g.shadowColor = `rgba(255,214,150,${gl.toFixed(3)})`; g.shadowBlur = 24; g.strokeStyle = '#FFF6DA'; g.lineWidth = 7; g.stroke(); g.shadowBlur = 0; }
      g.setTransform(1, 0, 0, 1, 0, 0);
      vignette(0.35);
    }

    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      if (time >= K.river) river(time); else if (time >= K.court) court(time); else if (time >= K.mic) room(time, true); else if (time >= K.stamps) draft(time); else room(time, false);
      grainOn(time);
      overlay(time);
    }

    // ---- words --------------------------------------------------------------------------------------
    const comm = label(); comm.textContent = 'Independent commission';
    const stamp = (text, x, y, rot) => { const e = box({ left: x + 'px', top: y + 'px', font: '800 52px var(--font-text)', color: P.terra, letterSpacing: '0.06em', textTransform: 'uppercase', border: `6px solid ${P.terra}`, borderRadius: '10px', padding: '10px 26px', background: 'rgba(236,226,203,0.55)', transformOrigin: '50% 50%' }); e.textContent = text; e._rot = rot; return e; };
    const st = [stamp('Same number of people', 330, 300, -6), stamp('In one piece', 1020, 520, 4), stamp('Communities together', 440, 720, -3)];
    const race = label({ font: '600 58px var(--font-text)', color: '#1C2630', textShadow: '0 1px 12px rgba(255,250,240,0.9)' }); race.textContent = 'Maps drawn by race: can be struck down';
    const party = label({ top: '170px', font: '600 58px var(--font-text)', color: '#1C2630', textShadow: '0 1px 12px rgba(255,250,240,0.9)' }); party.innerHTML = `<b style="color:${P.terra}">2019:</b> maps drawn for a party are no longer judged`;
    const odd = label({ color: '#1C2630', textShadow: '0 1px 12px rgba(255,250,240,0.9)' }); odd.textContent = 'An odd shape alone proves nothing';
    const srcCourt = source('Source: Supreme Court of the United States'); srcCourt.style.color = 'rgba(28,38,48,0.85)'; srcCourt.style.textShadow = '0 1px 10px rgba(255,250,240,0.9)';
    const srcRules = source('Source: Brennan Center for Justice; Wikipedia');
    const srcOdd = source('Source: Brennan Center for Justice; Wikipedia'); srcOdd.style.color = 'rgba(28,38,48,0.85)'; srcOdd.style.textShadow = '0 1px 10px rgba(255,250,240,0.9)';
    function overlay(time) {
      show(comm, time, K.comm + 0.3, K.stamps);
      st.forEach((e, i) => { const a = K.stamps + 0.8 + i * 2.2, o = ramp(time, a, 0.18, out) * (1 - ramp(time, K.mic - 0.4, 0.4)), s = lerp(1.5, 1, ramp(time, a, 0.18, out)) + settle(time - a - 0.18) * 0.04;
        e.style.opacity = o.toFixed(3); e.style.transform = `rotate(${e._rot}deg) scale(${s.toFixed(3)})`; });
      show(srcRules, time, K.stamps + 0.8, K.mic);
      show(race, time, K.court + 0.4, K.river); show(party, time, K.y2019 + 0.2, K.river); show(srcCourt, time, K.court + 0.6, K.river);
      show(odd, time, K.river + 2.4, K.goal); show(srcOdd, time, K.river + 2.4, K.goal);
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();

// Scene 8 (script v1, p78-p99): India redraws its lines. A generic parliament building at dusk (no dome,
// no real building).
// The real India map (Natural Earth, public domain, visuals/data/india.js; borders as administered, every
// disputed area hatched and dashed, the convention on screen: decision D7): the 1971 lock on seat shares;
// Kerala and Tamil Nadu; the amendment passed; every state +50%, shares frozen until 2051; not
// gerrymandering. Then one state (Madhya Pradesh, as an example) with openly illustrative constituency
// lines that lift away; a Delimitation Commission public sitting (faceless); four questions pinned on
// the board. No faces; the real constituency map is never shown or imitated.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B', teal: '#3F7E86', ink: '#2E2A28' };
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

  SW.SCENES.s08_india = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const END = t.end - t.start + 2.0;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = { delim: T(80), map: T(81), south: T(82), argued: T(83), passed: T(84), plus: T(85), frozen: T(86), notg: T(87),
      state: T(88), lift: T(89), room: T(90), chair: T(91), drafts: T(92), qs: T(95), q: [T(96), T(97), T(98), T(99)] };
    function person(x, y, h, o) {
      const { coat, skin, hair, sway = 0, dark = 0, long = false, back = false } = o, u = h / 100;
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
      g.fillStyle = mix(hair, P.mid, dark); g.beginPath(); if (back) g.ellipse(0, -91 * u, 10 * u, 10.5 * u, 0, 0, 7); else g.ellipse(0, -95 * u, 10 * u, 6.5 * u, 0, Math.PI, 2 * Math.PI); g.fill();
      g.restore();
    }
    const SKIN = ['#8A5A3C', '#C68B63', '#E1B48F', '#6B4430', '#B57A55', '#D9A27C'], HAIR = ['#2A211C', '#4A3326', '#191512', '#6B4A2F', '#3A3A3A'];
    const COATS = ['#5E7C99', '#7A6A5A', '#4E6A60', '#8A7F70', '#6A5C78', '#4F5B66'];
    const grain = document.createElement('canvas'); grain.width = W + 128; grain.height = H + 128;
    { const gg = grain.getContext('2d'), im = gg.createImageData(grain.width, grain.height), rq = SW.rng(SW.seed('grain'));
      for (let i = 0; i < im.data.length; i += 4) { const v = (rq() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gg.putImageData(im, 0, 0); }
    const grainOn = (time, a = 0.07) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(grain, -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1; };
    const vignette = (a = 0.6, cx = W / 2, cy = H / 2) => { g.setTransform(1, 0, 0, 1, 0, 0); const v = g.createRadialGradient(cx, cy, H * 0.4, W / 2, H / 2, H * 1.1); v.addColorStop(0, 'rgba(8,12,16,0)'); v.addColorStop(1, `rgba(8,12,16,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H); };
    const glow = (x, y, r, rgba) => { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; };
    const push = (k, s, cx, cy) => { const z = 1 + s * k; g.setTransform(z, 0, 0, z, cx - cx * z, cy - cy * z); };
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
    const SHADOW = '0 2px 18px rgba(8,12,16,0.85)';
    const label = (css) => box(Object.assign({ left: '96px', top: '80px', font: '600 60px var(--font-text)', color: '#FFF8EA', textShadow: SHADOW }, css || {}));
    const source = (text) => { const e = box({ left: '96px', bottom: '54px', font: '500 44px var(--font-text)', color: 'rgba(255,248,234,0.82)', textShadow: SHADOW }); e.textContent = text; return e; };
    const show = (e, time, a, b, tf) => { const o = ramp(time, a, 0.45, out) * (1 - ramp(time, b - 0.45, 0.45)); e.style.opacity = o.toFixed(3); e.style.transform = (tf || '') + ` translateY(${((1 - o) * 10).toFixed(1)}px)`; return o; };
    const rr = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
    const townMap = (x, y, cell, lines, alpha = 1) => {   // the episode's 50 voters on a sheet; lines: 'rows' or 'none'
      const GRID = ['RYYYYRRRYY', 'YYYYRYYRRR', 'YRYRRRYRRR', 'YRRYYRRRRR', 'YYRYYRYYYR'];
      g.globalAlpha = alpha;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) { g.fillStyle = '#DCD2BA'; g.fillRect(x + c * cell + cell * 0.08, y + r * cell + cell * 0.08, cell * 0.84, cell * 0.84);
        g.fillStyle = GRID[r][c] === 'Y' ? P.ochre : P.terra; g.beginPath(); g.arc(x + (c + 0.5) * cell, y + (r + 0.5) * cell, cell * 0.16, 0, 7); g.fill(); }
      if (lines === 'rows') { g.strokeStyle = '#2E3640'; g.lineWidth = Math.max(2, cell * 0.06); for (let r = 0; r <= 5; r++) { g.beginPath(); g.moveTo(x, y + r * cell); g.lineTo(x + 10 * cell, y + r * cell); g.stroke(); } g.strokeRect(x, y, 10 * cell, 5 * cell); }
      g.globalAlpha = 1;
    };

    // ---- the India map (real outlines) ---------------------------------------------------------------
    const D = SW.data && SW.data.india; if (!D) throw new Error('scene s08_india: visuals/data/india.js is not loaded');
    const ST = Object.fromEntries(Object.entries(D.states).map(([n, s]) => [n, { p: new Path2D(s.d), c: s.c, d: s.d }]));
    const NB = Object.values(D.neighbours).map((d) => new Path2D(d)), DIS = D.disputed.map((a) => new Path2D(a.d));
    const hatch = (() => { const c = document.createElement('canvas'); c.width = c.height = 14; const x = c.getContext('2d'); x.strokeStyle = 'rgba(70,80,90,0.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 14); x.lineTo(14, 0); x.moveTo(-4, 4); x.lineTo(4, -4); x.moveTo(10, 18); x.lineTo(18, 10); x.stroke(); return g.createPattern(c, 'repeat'); })();
    const MAP = { x: 520, y: 70, s: 0.88 };
    function india(time, opt) {
      const { fill = () => null, dimOthers = 0, zoom = null } = opt || {};
      let s = MAP.s, x = MAP.x, y = MAP.y;
      if (zoom) { s = zoom.s; x = zoom.x; y = zoom.y; }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#CFE0DD'; g.fillRect(0, 0, W, H);   // water
      g.setTransform(s, 0, 0, s, x, y);
      const hair = 1.3 / s;
      g.lineJoin = 'round';
      for (const p of NB) { g.fillStyle = '#D8CEB8'; g.fill(p); g.strokeStyle = 'rgba(90,100,110,0.6)'; g.lineWidth = hair; g.stroke(p); }
      for (const [n, st] of Object.entries(ST)) {
        const f = fill(n);
        g.fillStyle = f || '#F0E7D3'; g.fill(st.p);
        if (dimOthers > 0 && !f) { g.fillStyle = `rgba(207,224,221,${dimOthers.toFixed(3)})`; g.fill(st.p); }
        g.strokeStyle = P.ink; g.lineWidth = hair; g.stroke(st.p);
      }
      for (const p of DIS) { g.fillStyle = hatch; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.restore(); g.fill(p); g.setLineDash([6 / s, 5 / s]); g.strokeStyle = P.ink; g.lineWidth = hair * 1.3; g.stroke(p); g.setLineDash([]); }
      return { s, x, y, at: (c) => [x + c[0] * s, y + c[1] * s] };
    }
    function lock(x, y, sz, closed) {   // a padlock; closed 0..1 lowers the shackle
      g.save(); g.translate(x, y); g.scale(sz / 100, sz / 100);
      g.strokeStyle = '#2E3640'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, 0 - 40 * (1 - closed)); g.lineTo(-30, -40 - 40 * (1 - closed)); g.arc(0, -40 - 40 * (1 - closed), 30, Math.PI, 0); g.lineTo(30, -40 * (1 - closed) - (1 - closed) * 10); g.stroke();
      rr(-50, -6, 100, 84, 12, '#C9A15A'); g.fillStyle = 'rgba(255,240,200,0.4)'; g.fillRect(-44, 0, 88, 10);
      g.fillStyle = '#2E3640'; g.beginPath(); g.arc(0, 26, 10, 0, 7); g.fill(); g.fillRect(-4, 26, 8, 26);
      g.restore();
    }
    // ---- the generic Parliament at dusk ----------------------------------------------------------------
    function parliament(time, t0, t1) {
      const k = io((time - t0) / (t1 - t0));
      push(k, 0.06, 960, 560);
      const sky = g.createLinearGradient(0, 0, 0, 760); sky.addColorStop(0, '#2E4466'); sky.addColorStop(0.65, '#C98A70'); sky.addColorStop(1, '#F0B07A'); g.fillStyle = sky; g.fillRect(-100, -100, W + 200, 900);
      g.fillStyle = 'rgba(255,240,220,0.25)'; for (const [x, y, w] of [[300, 160, 260], [1450, 120, 320], [900, 70, 200]]) { g.beginPath(); g.ellipse(x + (time * 4) % 200, y, w, 26, 0, 0, 7); g.fill(); }
      const st = '#D9CDB8', sh = '#A89A84', ink = '#3E3832';
      // lawns and the forecourt
      g.fillStyle = '#4E6A4A'; g.fillRect(-100, 780, W + 200, 400); g.fillStyle = '#B8AC96'; g.beginPath(); g.moveTo(760, 780); g.lineTo(1160, 780); g.lineTo(1500, 1180); g.lineTo(420, 1180); g.closePath(); g.fill();
      // a raised central block with a flat roof and a deep shaded entrance (no dome: openly generic)
      g.fillStyle = st; g.fillRect(700, 230, 520, 140); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(700, 230, 520, 140);
      g.fillStyle = sh; g.fillRect(720, 250, 480, 120);
      for (let i = 0; i < 8; i++) rr(736 + i * 58, 272, 34, 80, 4, 'rgba(246,201,130,0.85)');
      g.fillStyle = st; g.fillRect(680, 214, 560, 22); g.strokeRect(680, 214, 560, 22);
      // the long colonnade
      g.fillStyle = sh; g.fillRect(240, 420, 1440, 300);
      for (let i = 0; i < 16; i++) { const x = 262 + i * 88; rr(x + 10, 450, 46, 120, 6, 'rgba(246,201,130,0.8)'); const cg = g.createLinearGradient(x, 0, x + 30, 0); cg.addColorStop(0, '#EFE6D4'); cg.addColorStop(1, '#B3A68E'); g.fillStyle = cg; g.fillRect(x - 12, 430, 30, 290); }
      g.fillStyle = st; g.fillRect(220, 360, 1480, 70); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(220, 360, 1480, 70);
      g.fillStyle = st; g.fillRect(200, 720, 1520, 30); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#CFC2AA' : st; g.fillRect(180 - i * 24, 750 + i * 8, 1560 + i * 48, 8); }
      g.setTransform(1, 0, 0, 1, 0, 0);
      glow(960, 520, 900, 'rgba(255,190,130,0.12)');
      vignette(0.55);
    }
    // ---- one state, with openly illustrative constituency lines -------------------------------------
    const STATE = 'Madhya Pradesh';
    const bbox = (() => { const n = ST[STATE].d.match(/-?\d+(\.\d+)?/g).map(Number); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); } return [x0, y0, x1, y1]; })();
    const mq = SW.rng(SW.seed('s08-mesh'));
    const MESH = (() => { const [x0, y0, x1, y1] = bbox, cell = 26, pts = {}, segs = [];
      for (let j = -1; j * cell * 0.86 <= y1 - y0 + cell; j++) for (let i = -1; i * cell <= x1 - x0 + cell; i++) pts[i + ',' + j] = [x0 + i * cell + (j % 2 ? cell / 2 : 0) + (mq() - 0.5) * cell * 0.5, y0 + j * cell * 0.86 + (mq() - 0.5) * cell * 0.5];
      for (const [k2, a] of Object.entries(pts)) { const [i, j] = k2.split(',').map(Number); for (const b of [pts[(i + 1) + ',' + j], pts[(i + (j % 2 ? 1 : 0)) + ',' + (j + 1)]]) if (b && mq() > 0.45) segs.push([a, b]); }
      return segs; })();
    const ZS = (() => { const [x0, y0, x1, y1] = bbox, s = Math.min(1100 / (x1 - x0), 760 / (y1 - y0)); return { s, x: 960 - ((x0 + x1) / 2) * s, y: 560 - ((y0 + y1) / 2) * s }; })();
    function stateShot(time) {
      const z = io((time - K.state) / 1.6), zoom = { s: lerp(MAP.s, ZS.s, z), x: lerp(MAP.x, ZS.x, z), y: lerp(MAP.y, ZS.y, z) };
      const m = india(time, { fill: (n) => (n === STATE ? '#F6EEDB' : null), dimOthers: 0.6 * z, zoom });
      // the lines: drawn in, then lifted away (up and out), leaving a blank state
      const din = ramp(time, K.state + 1.2, 1.2), up = ramp(time, K.lift + 0.6, 1.8);
      if (din > 0) { g.save(); g.setTransform(m.s, 0, 0, m.s, m.x, m.y - up * 160 / 1); g.clip(ST[STATE].p);
        g.strokeStyle = `rgba(63,126,134,${(0.85 * din * (1 - up)).toFixed(3)})`; g.lineWidth = 2 / m.s; g.lineCap = 'round'; g.beginPath(); for (const [a, b] of MESH) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); g.restore(); }
      g.setTransform(m.s, 0, 0, m.s, m.x, m.y); g.strokeStyle = P.ink; g.lineWidth = 3 / m.s; g.stroke(ST[STATE].p);
      g.setTransform(1, 0, 0, 1, 0, 0); vignette(0.3);
    }
    // ---- the public sitting --------------------------------------------------------------------------
    const pq = SW.rng(SW.seed('s08-room'));
    const BENCH = [0, 1, 2].map((i) => ({ x: 720 + i * 240, skin: SKIN[(pq() * 6) | 0], hair: HAIR[(pq() * 5) | 0], coat: ['#4F5B66', '#3E4A5A', '#5A5048'][i], ph: pq() * 6 }));
    const PUBLIC = Array.from({ length: 7 }, (_, i) => ({ x: [180, 330, 470, 1380, 1520, 1660, 1800][i], y: 1040 + (i % 2) * 20, skin: SKIN[(pq() * 6) | 0], hair: HAIR[(pq() * 5) | 0], coat: COATS[i % COATS.length], long: pq() < 0.5, ph: pq() * 6 }));
    function draftSheet(x, y, w, h, a) {   // a draft map pinned up: the state outline with faint new lines
      rr(x - 10, y - 10, w + 20, h + 20, 4, 'rgba(0,0,0,0.3)'); g.fillStyle = '#F2EAD6'; g.fillRect(x, y, w, h);
      const [x0, y0, x1, y1] = bbox, s = Math.min((w - 30) / (x1 - x0), (h - 30) / (y1 - y0)), ox = x + w / 2 - ((x0 + x1) / 2) * s, oy = y + h / 2 - ((y0 + y1) / 2) * s;
      g.save(); g.setTransform(...(() => { const m = g.getTransform(); return [m.a * s, 0, 0, m.d * s, m.a * ox + m.e, m.d * oy + m.f]; })());
      g.fillStyle = '#E4D9C0'; g.fill(ST[STATE].p); g.save(); g.clip(ST[STATE].p); g.strokeStyle = `rgba(63,126,134,${0.5 * a})`; g.lineWidth = 1.6 / s; g.beginPath(); for (const [p, q2] of MESH) if (((p[0] * 7 + p[1] * 3) | 0) % 3) { g.moveTo(p[0] + 6, p[1] - 4); g.lineTo(q2[0] + 6, q2[1] - 4); } g.stroke(); g.restore();
      g.strokeStyle = P.ink; g.lineWidth = 1.4 / s; g.stroke(ST[STATE].p); g.restore();
      g.fillStyle = P.terra; g.beginPath(); g.arc(x + w / 2, y + 6, 7, 0, 7); g.fill();
    }
    function sitting(time) {
      const k = io((time - K.room) / (K.qs - K.room));
      push(k, 0.06, 960, 520); g.transform(1, 0, 0, 1, -60 * k, 0);
      const wall = g.createLinearGradient(0, 0, 0, 700); wall.addColorStop(0, '#E5DCCB'); wall.addColorStop(1, '#C9BDA6'); g.fillStyle = wall; g.fillRect(-200, -100, W + 400, 820);
      g.fillStyle = 'rgba(0,0,0,0.06)'; for (let x = -200; x < W + 200; x += 240) g.fillRect(x, -100, 4, 820);
      // windows with daylight
      for (const x of [80, 1600]) { g.fillStyle = '#DDE9EE'; g.fillRect(x, 120, 240, 360); g.strokeStyle = '#8C7E68'; g.lineWidth = 10; g.strokeRect(x, 120, 240, 360); g.lineWidth = 5; g.beginPath(); g.moveTo(x + 120, 120); g.lineTo(x + 120, 480); g.moveTo(x, 300); g.lineTo(x + 240, 300); g.stroke(); }
      // the boards with draft maps on easels, left and right
      for (const [x, y] of [[380, 200], [1260, 200]]) { rr(x - 20, y - 20, 300, 380, 8, '#8A6A48'); draftSheet(x, y, 260, 340, 1); g.strokeStyle = '#4A3424'; g.lineWidth = 10; g.beginPath(); g.moveTo(x + 40, y + 360); g.lineTo(x - 10, 760); g.moveTo(x + 220, y + 360); g.lineTo(x + 270, 760); g.stroke(); }
      const fl = g.createLinearGradient(0, 720, 0, 1160); fl.addColorStop(0, '#9C8E78'); fl.addColorStop(1, '#6A5E4E'); g.fillStyle = fl; g.fillRect(-200, 720, W + 400, 500);
      // the Commission at its table; the chair's seat has a high back
      rr(918, 330, 124, 220, 14, '#5A3E2A');
      for (const m of BENCH) person(m.x, 640, 300, { coat: m.coat, skin: m.skin, hair: m.hair, sway: Math.sin(time * 0.8 + m.ph) * 0.4 });
      const tb = g.createLinearGradient(0, 560, 0, 700); tb.addColorStop(0, '#6B4A30'); tb.addColorStop(1, '#4A3220'); g.fillStyle = tb; g.fillRect(560, 560, 800, 150); g.fillStyle = '#7E5A3A'; g.fillRect(540, 548, 840, 20);
      g.fillStyle = '#F2EAD6'; for (const m of BENCH) g.fillRect(m.x - 34, 540, 68, 12);
      // members of the public, reading and writing (from behind)
      for (const r of PUBLIC) person(r.x, r.y, 380, { coat: r.coat, skin: r.skin, hair: r.hair, back: true, long: r.long, sway: Math.sin(time * 0.9 + r.ph) * 0.4 });
      g.setTransform(1, 0, 0, 1, 0, 0);
      glow(960, 300, 900, 'rgba(255,240,210,0.12)');
      vignette(0.4);
    }
    // ---- the board: a draft map and the four questions -------------------------------------------------
    function board(time) {
      const k = io((time - K.qs) / (END - K.qs));
      push(k, 0.04, 960, 540);
      g.fillStyle = '#8A6A48'; g.fillRect(-100, -100, W + 200, H + 200);
      g.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 500; i++) g.fillRect((i * 97) % W, (i * 61) % H, 3, 3);
      g.save(); g.translate(130, 130); g.rotate(-0.02); draftSheet(0, 0, 620, 820, 1); g.restore();
      // the four cards (their words are HTML, placed over these sheets)
      CARDS.forEach((c, i) => { const a = ramp(time, K.q[i], 0.35, out); if (a <= 0) return;
        g.save(); g.globalAlpha = a; g.translate(c.x, c.y - (1 - a) * 30); g.rotate(c.rot * Math.PI / 180); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(8, 10, c.w, c.h); g.fillStyle = '#F6F0E2'; g.fillRect(0, 0, c.w, c.h);
        g.fillStyle = P.terra; g.beginPath(); g.arc(c.w / 2, 14, 9, 0, 7); g.fill(); g.restore(); });
      g.setTransform(1, 0, 0, 1, 0, 0);
      vignette(0.45);
    }
    const CARDS = [{ x: 850, y: 100, w: 940, h: 180, rot: 0.6 }, { x: 850, y: 320, w: 940, h: 180, rot: -0.6 }, { x: 850, y: 540, w: 940, h: 180, rot: 0.5 }, { x: 850, y: 760, w: 940, h: 180, rot: -0.4 }];

    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      if (time < K.map) parliament(time, 0, K.map);
      else if (time < K.passed) {
        const south = ramp(time, K.south, 0.8), wave = (n) => (south > 0 && (n === 'Kerala' || n === 'Tamil Nadu') ? mix('#F0E7D3', '#6FA6A8', south) : null);
        const m = india(time, { fill: wave });
        g.setTransform(1, 0, 0, 1, 0, 0);
        const lk = ramp(time, K.map + 0.3, 0.6, out) * (1 - ramp(time, K.south - 0.2, 0.5)); if (lk > 0) { g.globalAlpha = lk; lock(1530, 520, 150, ramp(time, K.map + 1.2, 0.4, out)); g.globalAlpha = 1; }
        vignette(0.25);
      } else if (time < K.plus) parliament(time, K.passed, K.plus + 4);
      else if (time < K.state) {
        const names = Object.keys(ST), wv = (n) => { const c = ST[n].c, a = ramp(time, K.plus + 0.3 + (c[1] / 1078) * 1.4, 0.5) * (1 - ramp(time, K.plus + 1.2 + (c[1] / 1078) * 1.4, 0.8)); return a > 0 ? mix('#F0E7D3', '#E7C77A', a) : null; };
        india(time, { fill: wv });
        g.setTransform(1, 0, 0, 1, 0, 0);
        const lk = ramp(time, K.frozen + 0.3, 0.5, out) * (1 - ramp(time, K.notg - 0.2, 0.5)); if (lk > 0) { g.globalAlpha = lk; lock(1530, 520, 150, ramp(time, K.frozen + 1.0, 0.4, out)); g.globalAlpha = 1; }
        const dm = ramp(time, K.notg, 0.5); if (dm > 0) { g.fillStyle = `rgba(16,30,39,${(0.6 * dm).toFixed(3)})`; g.fillRect(0, 0, W, H); }
        vignette(0.25);
      } else if (time < K.room) stateShot(time);
      else if (time < K.qs) sitting(time);
      else board(time);
      grainOn(time, 0.06);
      overlay(time);
    }

    // ---- words ------------------------------------------------------------------------------------------
    const dark = { color: '#1C2630', textShadow: '0 1px 12px rgba(255,250,240,0.9)' };
    const delim = label({ letterSpacing: '0.12em', font: '700 64px var(--font-text)' }); delim.textContent = 'DELIMITATION';
    const y1971 = box({ left: '1630px', top: '470px', font: '700 72px var(--font-display)', color: '#1C2630' }); y1971.textContent = '1971';
    const south = label(dark); south.textContent = 'Kerala · Tamil Nadu';
    const passed = label({ font: '800 64px var(--font-text)', letterSpacing: '0.06em', color: '#FFF1D8' }); passed.innerHTML = `<span style="color:${P.ochre}">PASSED</span> · December 2026`;
    const plus = label(dark); plus.innerHTML = `<b style="color:${P.terra}">+50%</b> seats for every state`;
    const frozen = label(Object.assign({ top: '170px' }, dark)); frozen.textContent = 'Shares frozen until 2051';
    const y2051 = box({ left: '1630px', top: '470px', font: '700 72px var(--font-display)', color: '#1C2630' }); y2051.textContent = '2051';
    const notg = box({ left: '50%', top: '44%', font: '700 96px var(--font-display)', color: '#FFF6E4', textShadow: SHADOW }); notg.textContent = 'Not gerrymandering';
    const chair = label(dark); chair.textContent = 'Chair: a Supreme Court judge (serving or former)';
    const drafts = label(Object.assign({ top: '170px' }, dark)); drafts.textContent = 'Draft maps · public sittings';
    const conv = box({ right: '96px', bottom: '54px', font: '500 44px var(--font-text)', color: 'rgba(28,38,48,0.8)' }); conv.textContent = 'Borders as administered; disputed areas hatched';
    const srcWiki = source('Source: Wikipedia'), srcNews = source('Source: The Hindu; Hindustan Times'), srcPRS = source('Source: PRS Legislative Research'), srcPRS2 = source('Source: PRS Legislative Research');
    for (const e of [srcWiki, srcPRS]) Object.assign(e.style, { color: 'rgba(28,38,48,0.85)', textShadow: '0 1px 10px rgba(255,250,240,0.9)' });
    Object.assign(srcPRS2.style, { color: 'rgba(28,38,48,0.85)', textShadow: '0 1px 10px rgba(255,250,240,0.9)' });
    const QTEXT = ['Same number of people?', 'Follow the land and known borders?', 'Can the public see and challenge?', 'Free from political pressure?'];
    const qs = QTEXT.map((s, i) => { const c = CARDS[i], e = box({ left: (c.x + 44) + 'px', top: (c.y + 56) + 'px', font: '600 52px var(--font-text)', color: '#1C2630' }); e.textContent = s; return e; });
    function overlay(time) {
      show(delim, time, K.delim + 0.3, K.map);
      show(y1971, time, K.map + 1.0, K.south);
      show(south, time, K.south + 0.6, K.passed); show(srcWiki, time, K.map + 0.4, K.passed);
      show(conv, time, K.map + 0.4, K.passed); if (time >= K.plus) show(conv, time, K.plus + 0.2, K.room);
      show(passed, time, K.passed + 0.5, K.plus); show(srcNews, time, K.passed + 0.5, K.plus);
      show(plus, time, K.plus + 0.5, K.notg); show(frozen, time, K.frozen + 0.3, K.notg); show(y2051, time, K.frozen + 0.9, K.notg);
      show(notg, time, K.notg + 0.4, K.state, 'translateX(-50%)');
      show(srcPRS, time, K.plus + 0.5, K.state);
      show(chair, time, K.chair + 0.4, K.drafts + 3); show(drafts, time, K.drafts + 0.4, K.qs); show(srcPRS2, time, K.chair + 0.4, K.qs);
      qs.forEach((e, i) => { const o = ramp(time, K.q[i] + 0.15, 0.35, out); e.style.opacity = o.toFixed(3); e.style.transform = `translateY(${((1 - o) * -30).toFixed(1)}px) rotate(${CARDS[i].rot}deg)`; });
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();

// Scene 9 (script v1, p100-p106): the closing. The invented town at dusk, street lamps on. One continuous
// pull-back and rise from the street until the whole town and the packed map's five districts are in view;
// the Yellow and Red fade from the people until only the boundary lines remain, glowing; fade to black;
// the final question. Faceless figures; counts asserted.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', terraLt: '#E5826B' };
  const must = (ok, msg) => { if (!ok) throw new Error('scene s09_close: ' + msg); };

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



  SW.SCENES.s09_close = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const END = t.end - t.start + 3.0;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = { wide: T(101), lines: T(101) + 0.6, fade: T(103), black: T(104) + 0.4, q1: T(105), q2: T(106) };

    // ---- the world (metres; x east, y up, z south) ---------------------------------------------------
    const BL = 32, ST = 12;
    const X = (c) => c * (BL + ST), Z = (r) => r * (BL + ST);
    const TW = X(9) + BL, TD = Z(4) + BL, CX = TW / 2, CZ = TD / 2;
    const SX = X(5) - ST / 2;                                            // the central north-south street
    const SQ = [CX - 70, TD + ST, CX + 70, TD + 90];                     // the town square, south of the town
    const SUN = norm([-0.7, 0.3, 0.42]);
    const HAZE = '#A88A8E';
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
    const cam = spline([
      [0, [SX + 3.6, 1.7, Z(3) + 40, SX + 1.0, 14, Z(0) - 40]],
      [K.wide * 0.55, [SX + 30, 40, Z(4) + 90, SX - 10, 6, Z(2)]],
      [K.wide + 1.5, [CX + 60, 330, TD + 330, CX, 0, CZ + 10]],
      [K.black + 1, [CX + 20, 470, TD + 300, CX, 0, CZ + 6]],
    ]);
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
    const fog = (col, w) => mix(col, HAZE, clamp((dist(w) - 500 - C.p[1] * 1.2) / 2600) * 0.6 * (1 - 0.5 * clamp(C.p[1] / 2600)));   // haze by distance beyond the camera's height
    const shade = (col, n, w, dark = 0) => {   // flat illustrated shading: lit side warm, shadow side cool
      const lam = Math.max(0, dot(n, SUN)), lit = mix(col, '#FFF1D6', 0.18 * lam), sh = mix(col, '#40506A', 0.42);
      return mix(fog(mix(sh, lit, 0.25 + 0.75 * lam), w), P.mid, dark);
    };
    // ---- a person, drawn standing at a screen point, `h` px tall (no face, ARCHITECTURE §7a) ---------------
    function person(x, y, h, o) {
      const { coat, skin, hair, sway = 0, dark = 0, long = false, stride = 0 } = o, u = h / 100;
      g.save(); g.translate(x, y); g.rotate(sway * 0.035);
      g.lineCap = 'round'; g.strokeStyle = mix('#2E3640', P.mid, dark); g.lineWidth = 9 * u;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5 * u, -44 * u); g.lineTo(s * 6 * u + s * stride * 11 * u, -2 * u); g.stroke(); }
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
      sky.addColorStop(0, '#2C4467'); sky.addColorStop(0.55, '#6E7FA3'); sky.addColorStop(0.85, '#E7A57A'); sky.addColorStop(1, '#F0875A');
      g.fillStyle = sky; g.fillRect(0, 0, W, Math.max(0, hy + 4));
      const sunX = W * 0.12 - (C.f[0] * 900), sunY = hy - 120;   // the sun low in the west
      const sg = g.createRadialGradient(sunX, sunY, 10, sunX, sunY, 620); sg.addColorStop(0, 'rgba(255,220,180,0.6)'); sg.addColorStop(0.15, 'rgba(255,200,150,0.3)'); sg.addColorStop(1, 'rgba(255,220,160,0)');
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
    function voter(L, time) {
      const [x, z] = L.person, c = toCam([x, 0, z]); if (c[2] < NEAR) return;
      const s = proj(c), hm = lerp(1.75, 6.5, clamp((C.p[1] - 2) / 120));
      const hpx = (hm / c[2]) * F; if (hpx < 3) return;
      const coat = mix(L.v === 'Y' ? P.ochre : P.terra, '#8C9096', ramp(time, K.fade, 2.0));   // the colours fade: only the lines remain
      g.fillStyle = 'rgba(30,30,60,0.28)'; g.beginPath(); g.ellipse(s[0] + hpx * 0.12, s[1], hpx * 0.2, hpx * 0.05, 0, 0, 7); g.fill();
      person(s[0], s[1], hpx, { coat, skin: L.skin, hair: L.hair, sway: Math.sin(time * 1.2 + L.ph), long: L.long });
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
    function lampPost(x, z, time) {   // a street lamp, lit for the evening
      poly([[x - 0.12, 0, z], [x + 0.12, 0, z], [x + 0.12, 5.5, z], [x - 0.12, 5.5, z]], fog('#2E3036', [x, 0, z]));
      const c = toCam([x, 5.6, z]); if (c[2] < NEAR) return; const s = proj(c), r = Math.min(46, (3.2 / c[2]) * F);
      g.globalCompositeOperation = 'lighter';
      const gl = g.createRadialGradient(s[0], s[1], 0, s[0], s[1], r * 1.1); gl.addColorStop(0, 'rgba(255,214,150,0.4)'); gl.addColorStop(1, 'rgba(255,214,150,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(s[0], s[1], r * 1.1, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#FFE7B8'; g.beginPath(); g.arc(s[0], s[1], Math.max(1.5, r * 0.18), 0, 7); g.fill();
    }
    const LAMPS = []; for (let r = 0; r < ROWS; r++) { LAMPS.push([X(4) + BL + 1.2, Z(r) + BL * 0.5]); LAMPS.push([X(5) - 1.2, Z(r) + BL * 0.1]); }

    const grain = document.createElement('canvas'); grain.width = W + 128; grain.height = H + 128;
    { const gg = grain.getContext('2d'), im = gg.createImageData(grain.width, grain.height), rq = SW.rng(SW.seed('grain'));
      for (let i = 0; i < im.data.length; i += 4) { const v = (rq() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gg.putImageData(im, 0, 0); }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      setCam(time);
      drawSky(time);
      drawGround(time);
      for (const L of LOTS) {
        const x0 = X(L.c), z0 = Z(L.r);
        poly([[x0, 0.03, z0], [x0 + BL, 0.03, z0], [x0 + BL, 0.03, z0 + BL], [x0, 0.03, z0 + BL]], fog((L.c + L.r) % 2 ? '#93B56E' : '#89AE62', [x0, 0, z0]));
      }
      const lk = EDGES.map((e, i) => ramp(time, K.lines + (i / EDGES.length) * 1.6, 0.5, out));
      EDGES.forEach((e, i) => { if (lk[i] > 0) lineSeg(e, lk[i]); });
      const objs = [];
      for (const L of LOTS) {
        const [x0, x1, z0, z1] = L.box; objs.push({ d: toCam([(x0 + x1) / 2, 4, (z0 + z1) / 2])[2], f: () => house(L, time) });
        if (L.tree) objs.push({ d: toCam([L.tree[0], 4, L.tree[1]])[2], f: () => tree(L.tree, 0) });
        objs.push({ d: toCam([L.person[0], 1, L.person[1]])[2], f: () => voter(L, time) });
      }
      for (const [x, z] of LAMPS) objs.push({ d: toCam([x, 3, z])[2], f: () => lampPost(x, z, time) });
      for (const tr of TREES) { const c = toCam([tr[0], 4, tr[1]]); if (c[2] > NEAR && Math.abs(c[0] / c[2]) < 1.2) objs.push({ d: c[2], f: () => tree(tr, 0) }); }
      objs.sort((a, b) => b.d - a.d).forEach((o) => { if (o.d > NEAR) o.f(); });
      // dusk deepens as the colours fade; the lines keep a glow
      const dusk = 0.24 + 0.1 * clamp(C.p[1] / 300) + 0.22 * ramp(time, K.fade, 2.5);
      g.fillStyle = `rgba(30,38,84,${dusk.toFixed(3)})`; g.fillRect(0, 0, W, H);
      if (time > K.fade) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * ramp(time, K.fade, 2.0); EDGES.forEach((e) => lineSeg(e, 1)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.1); vg.addColorStop(0, 'rgba(16,30,39,0)'); vg.addColorStop(1, 'rgba(16,30,39,0.55)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      const bk = ramp(time, K.black, 1.6); if (bk > 0) { g.fillStyle = `rgba(8,12,16,${bk.toFixed(3)})`; g.fillRect(0, 0, W, H); }
      g.globalAlpha = 0.07; g.drawImage(grain, -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1;
      overlay(time);
    }
    const box = (css) => { const e = SW.html('div', { 'data-text': '' }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0, left: '50%' }, css); return e; };
    const q1 = box({ top: '38%', font: '600 76px var(--font-display)', color: '#FFF6E4' }); q1.textContent = 'Should politicians choose their voters?';
    const q2 = box({ top: '52%', font: '600 76px var(--font-display)', color: '#E8C778' }); q2.textContent = 'Or should voters choose their politicians?';
    function overlay(time) {
      for (const [e, a] of [[q1, K.q1], [q2, K.q2]]) { const o = ramp(time, a, 0.8, out); e.style.opacity = o.toFixed(3); e.style.transform = `translateX(-50%) translateY(${((1 - o) * 12).toFixed(1)}px)`; }
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();
// Key-point cards (creator, 8 Dec 2026: "the viewer need to read some of the details and follow the
// voiceover"). One short card per key line, shown from the moment its paragraph is spoken until the
// next card or the scene's end. Every card restates the approved script (v2): no new facts.
// Appended after the scene builders: it wraps each SW.SCENES entry and adds the cards to its layer.
(function () {
  const SW = window.SW;
  const Y = '#E6BE66';
  const b = (s) => `<b style="color:${Y};font-weight:700">${s}</b>`;
  // [paragraph, html, position]: bl bottom-left (above the source line), br bottom-right,
  // bc bottom-centre (on the map scenes, under the sheet), tl top-left (below a scene title)
  const KP = [
    [1, `${b('50 voters')} in one town`],
    [2, `Half ${b('Yellow')} · half ${b('Red')}`],
    [4, `Yellow wins ${b('4 of 5 seats')} with no more supporters`],
    [10, `The answer: ${b('the lines on the map')}`],
    [13, `${b('Districts:')} the map cut into areas`],
    [14, `Each district elects ${b('one representative')}`],
    [15, `Most votes in a district ${b('wins its seat')}`],
    [16, `${b('Census:')} everyone counted, so districts keep about the same number of people`],
    [17, `${b('Redistricting')} is normal, and needed`],
    [18, `The problem: lines drawn ${b('to help one party')}`],
    [19, `Lines about ${b('the result')}, not the people`],
    [25, `New lines · ${b('not one voter moves')}`, 'bc'],
    [29, `Step 1: ${b('10 Red voters')} in one district`, 'bc'],
    [31, `Step 2: the other ${b('15 Red voters')} spread over four districts`, 'bc'],
    [32, `In each: Yellow ${b('6 or 7')} · Red ${b('3 or 4')}`, 'bc'],
    [36, `Nobody changed their vote`, 'bc'],
    [40, `${b('Packing:')} the other side's voters squeezed into a few districts`, 'bc'],
    [41, `They win there ${b('by a huge margin')}`, 'bc'],
    [44, `${b('Cracking:')} a group split across many districts`, 'bc'],
    [45, `Too few to win ${b('in any of them')}`, 'bc'],
    [48, `${b('Pack')} some voters · ${b('crack')} the rest`, 'bc'],
    [49, `Far ${b('more seats')} than votes`, 'bc'],
    [52, `The map was drawn ${b('to help his party')}`, 'br'],
    [53, `A newspaper cartoon: ${b('half map, half salamander')}`],
    [56, `Gerry lost his own election · ${b('his party kept control')}`],
    [59, `The link between ${b('votes and seats')} can be bent`],
    [60, `${b('1')} · Elections become less of a contest`, 'stack'],
    [62, `${b('2')} · Voters can lose their say`, 'stack'],
    [64, `${b('3')} · Safe seats: less pressure to listen to the other side`, 'stack'],
    [66, `Does every vote have ${b('a fair chance to count?')}`],
    [69, `${b('Way 1:')} independent commissions, not politicians`],
    [70, `${b('Way 2:')} rules every district must follow`],
    [71, `${b('Way 3:')} open maps the public can question`],
    [72, `${b('Way 4:')} courts, in some cases`],
    [74, `Lines can follow ${b('a river, a city limit or a community')}`],
    [75, `No single answer ${b('works everywhere')}`],
    [77, `Lines should ${b('represent the people')}, not protect those in power`],
    [80, `${b('Delimitation:')} India's redrawing of lines, using the census`],
    [81, `Seats per state ${b('frozen for 50 years')}, on the 1971 census`, 'bl:560'],
    [82, `Slower population growth · ${b('would lose seats')}`, 'br'],
    [84, `${b('A change to the Constitution')}`],
    [87, `A debate about ${b('how many seats each state gets')}`],
    [89, `Next: constituencies ${b('inside each state')} redrawn on the latest census`],
    [91, `With the chair: ${b('the Election Commission')} and the state's Election Commissioner`],
    [92, `${b('Compact areas')} that follow the land and existing borders`],
    [93, `Redrawing as population changes is ${b('normal')}`],
    [94, `Gerrymandering = lines drawn ${b('for an unfair edge')}`],
    [101, `Who wins · ${b('whose voice is heard')} · who holds power`],
    [103, `Which voters are ${b('grouped together')}`],
  ];
  const POS = {
    bl: { left: '96px', bottom: '130px' },
    br: { right: '96px', bottom: '130px', textAlign: 'right' },
    bc: { left: '50%', bottom: '60px', transform: 'translateX(-50%)' },
    tl: { left: '96px', top: '170px' },
  };
  const card = (layer, html, pos) => {
    const e = SW.html('div', { 'data-text': '', class: 'sw-keypoint' }, layer);
    Object.assign(e.style, {
      position: 'absolute', maxWidth: '1180px', padding: '14px 26px 16px', borderRadius: '6px',
      background: 'rgba(16,30,39,0.84)', borderLeft: `6px solid ${Y}`, boxShadow: '0 6px 24px rgba(0,0,0,0.28)',
      font: '600 48px/1.2 var(--font-text)', color: '#FFF8EA', whiteSpace: pos === 'bc' ? 'nowrap' : 'normal',
    }, POS[pos.split(':')[0]], pos.includes(':') ? { maxWidth: pos.split(':')[1] + 'px' } : {});
    e.innerHTML = html;
    return e;
  };
  for (const id of Object.keys(SW.SCENES)) {
    const build = SW.SCENES[id];
    SW.SCENES[id] = function (tl, ctx, layer, t) {
      build(tl, ctx, layer, t);
      const inScene = KP.filter(([n]) => { const s = t.p(n); return s >= t.start - 0.01 && s < t.end; });
      const mine = inScene.filter((k) => k[2] !== 'stack');
      // numbered points (creator, 8 Dec: "point 1 visuals go before we finish saying point 1"): one list
      // that grows 1, 2, 3 at bottom left. Each point stays while it is explained; earlier points dim.
      const stack = inScene.filter((k) => k[2] === 'stack');
      if (stack.length) {
        const box = SW.html('div', {}, layer);
        Object.assign(box.style, { position: 'absolute', left: '96px', bottom: '130px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '14px' });
        const last = stack[stack.length - 1][0];
        const z = Math.min(t.end - 0.25, t.pEnd(last) + 1.2);
        stack.forEach(([n, html], i) => {
          const e = card(box, html, 'bl');
          Object.assign(e.style, { position: 'relative', left: 'auto', bottom: 'auto' });
          const a = t.p(n) + 0.15;
          tl.set(e, { autoAlpha: 0 }, 0);
          tl.fromTo(e, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, a);
          if (i + 1 < stack.length) tl.to(e, { color: 'rgba(255,248,234,0.6)', borderLeftColor: 'rgba(230,190,102,0.45)', duration: 0.35 }, t.p(stack[i + 1][0]) + 0.15);
          tl.to(e, { autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, z - 0.3);
        });
      }
      mine.forEach(([n, html, pos], i) => {
        const e = card(layer, html, pos || 'bl');
        const a = t.p(n) + 0.15;
        const later = inScene.find((k) => t.p(k[0]) > t.p(n)); const next = later ? t.p(later[0]) : Infinity;
        const z = Math.min(next - 0.05, t.end - 0.25, Math.max(t.pEnd(n) + 2.5, a + 3));
        tl.set(e, { autoAlpha: 0 }, 0);
        tl.fromTo(e, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, a);
        tl.to(e, { autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, Math.max(a + 0.5, z - 0.3));
      });
      // camera drift (creator, 8 Dec: "from the 3rd minute the video goes and the voice comes in"):
      // scenes 5 and 8 held still for 5-7 s under the voice. A slow push and sway on the picture
      // canvas only; HTML text stays put. In Scene 8 it fades out before the question board, whose
      // card text is placed over the canvas.
      const DRIFT = { s05_1812: [t.start, t.end], s08_india: [t.start, t.p(95) - 0.6] };
      const span = DRIFT[id], cv = span && layer.querySelector('canvas');
      if (cv) {
        cv.style.transformOrigin = '50% 50%';
        const amp = (x) => Math.min(1, Math.max(0, (x - span[0]) / 1.5)) * Math.min(1, Math.max(0, (span[1] - x) / 1.2));
        const set = (x) => {
          const a = amp(x), s = 1 + a * (0.03 + 0.015 * Math.sin((2 * Math.PI * x) / 11));
          cv.style.transform = `translate(${(a * 12 * Math.sin((2 * Math.PI * x) / 17)).toFixed(2)}px, ${(a * 6 * Math.sin((2 * Math.PI * x) / 13)).toFixed(2)}px) scale(${s.toFixed(5)})`;
        };
        const clock = { x: t.start };
        tl.fromTo(clock, { x: t.start }, { x: t.end, duration: t.end - t.start, ease: 'none', onUpdate() { set(clock.x); } }, t.start);
      }
    };
  }
})();
