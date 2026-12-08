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
