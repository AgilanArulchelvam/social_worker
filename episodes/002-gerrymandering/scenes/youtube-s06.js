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
