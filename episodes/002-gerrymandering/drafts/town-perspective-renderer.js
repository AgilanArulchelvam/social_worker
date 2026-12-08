// Style test A, v2 (creator, 7 Dec 2026: "Change the colour, make it feel like 3D, adding sky and
// everything"): the cracking explanation (script v2, p18-p22) as an illustrated town drawn in true
// perspective under a golden-hour sky. One continuous camera: at eye level among the Red
// neighbours while boundaries rise between them, then up into the air over the whole town, where
// the five districts form and all turn Yellow. Illustrated, not photographic: flat-shaded faces lit
// by the sun, ink outlines, cast shadows, haze with distance. A tiny perspective renderer on a 2D
// canvas; everything is a pure function of the scene's time. Invented example; counts asserted.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957' };
  const must = (ok, msg) => { if (!ok) throw new Error('youtube-cracka: ' + msg); };

  const COLS = 10, ROWS = 5;
  const party = (c) => (c < 6 ? 'A' : 'B');
  const tally = [0, 1, 2, 3, 4].map(() => { const x = { A: 0, B: 0 }; for (let c = 0; c < COLS; c++) x[party(c)]++; return x; });
  must(tally.every((x) => x.A === 6 && x.B === 4), 'every district (a row) is 6 Yellow, 4 Red');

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
    const tan = keys.map((k, i) => (i === 0 || i === n - 1 ? k[1].map(() => 0) : keys[i - 1][1].map((x, j) => (keys[i + 1][1][j] - x) / (keys[i + 1][0] - keys[i - 1][0]))));
    return (t) => {
      if (t <= keys[0][0]) return keys[0][1].slice();
      if (t >= keys[n - 1][0]) return keys[n - 1][1].slice();
      let i = 1; while (keys[i][0] < t) i++;
      const [t0, a] = keys[i - 1], [t1, b] = keys[i], h = t1 - t0, s = (t - t0) / h;
      const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
      return a.map((x, j) => h00 * x + h10 * h * tan[i - 1][j] + h01 * b[j] + h11 * h * tan[i][j]);
    };
  }

  SW.SCENES.crack = function (tl, ctx, layer, t) {
    const W = 1920, H = 1080;
    const T = (n) => t.p(n) - t.start;
    const canvas = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(canvas.style, { position: 'absolute', left: 0, top: 0 });
    const g = canvas.getContext('2d');
    const K = {
      lines: T(19) + 0.6,      // boundaries rise between the neighbours
      crane: T(19) + 2.1,      // the camera starts to rise
      west: T(20) + 0.4,       // Yellow's lines run on across the whole town
      wash: T(21) + 0.1,       // five districts take their shades
      counts: T(21) + 1.9,     // 6 Yellow, 4 Red
      win: T(22) + 0.1,        // each district turns Yellow
      result: T(22) + 2.2,
    };

    // ---- the world (metres; x east, y up, z south) -----------------------------------------------------
    const BL = 32, ST = 12, RIVER = 26;
    const X = (c) => c * (BL + ST) + (c >= 6 ? RIVER : 0), Z = (r) => r * (BL + ST);
    const TW = X(9) + BL, TD = Z(4) + BL, CX = TW / 2, CZ = TD / 2;
    const RX0 = X(5) + BL + ST / 2, RX1 = X(6) - ST / 2;                 // river banks
    const rowLine = (k) => (k <= 0 ? -ST / 2 : k >= ROWS ? TD + ST / 2 : Z(k) - ST / 2);
    const EAST = TW + ST / 2, WEST = -ST / 2, RED_W = X(6) - ST / 2;
    const SUN = norm([-0.62, 0.5, 0.42]);                                 // toward the sun: low, west-southwest
    const HAZE = '#EAD9B8';
    const q = SW.rng(SW.seed('crack-A2'));
    const WALLS = ['#F3EBDC', '#E6ECEA', '#DCE7EE', '#E9E2F0', '#DDEBDD', '#F0E6D8'];
    const ROOFS = ['#4E6A86', '#3F6B6A', '#5B5F6E', '#6B5B53', '#476E8F', '#556B55'];
    const SKIN = ['#8A5A3C', '#C68B63', '#E1B48F', '#6B4430', '#B57A55', '#D9A27C'], HAIR = ['#2A211C', '#4A3326', '#191512', '#6B4A2F', '#3A3A3A'];
    const LOTS = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const w = 15 + q() * 6, d = 10 + q() * 3, h = 6 + q() * 3.5, x0 = X(c) + 3 + q() * (BL - w - 6), z0 = Z(r) + 3 + q() * 3;
      LOTS.push({ c, r, party: party(c), wall: WALLS[(q() * WALLS.length) | 0], roof: ROOFS[(q() * ROOFS.length) | 0],
        box: [x0, x0 + w, z0, z0 + d, h, 3 + q() * 2], tree: q() < 0.7 ? [X(c) + (q() < 0.5 ? 5 : BL - 5), Z(r) + BL - 6 - q() * 4, 4 + q() * 2] : null,
        person: [c === 7 ? X(c) + BL - 3.5 : c === 8 ? X(c) + 3.5 : X(c) + BL / 2 + (q() - 0.5) * 8, Z(r) + BL - 6 + (q() - 0.5) * 3], skin: SKIN[(q() * 6) | 0], hair: HAIR[(q() * 5) | 0], ph: q() * 6, long: q() < 0.4 });
    }
    const TREES = [];   // the countryside: woods and lines of trees beyond the town
    for (let i = 0; i < 420; i++) {
      const x = -900 + q() * (TW + 1800), z = -1300 + q() * (TD + 1700);
      if (x > -40 && x < TW + 40 && z > -40 && z < TD + 40) continue;
      if (x > RX0 - 30 && x < RX1 + 30) continue;
      TREES.push([x, z, 5 + q() * 4]);
    }
    const FIELDS = [];  // field patches in a few greens and wheat
    for (let i = 0; i < 70; i++) { const x = -1000 + q() * (TW + 2000), z = -1600 + q() * (TD + 1900), w = 80 + q() * 160, d = 60 + q() * 120;
      if (x + w > -60 && x < TW + 60 && z + d > -60 && z < TD + 60) continue; if (x < RX1 + 20 && x + w > RX0 - 20) continue;
      FIELDS.push([x, z, w, d, ['#A9C77E', '#9CBB6E', '#C8CF86', '#B4C97A', '#D8C98A'][(q() * 5) | 0]]); }
    const HILLS = [];   // distant hills, three layers
    for (let L = 0; L < 3; L++) { const pts = [], zf = -2600 - L * 900, step = 260; for (let x = -4000; x <= TW + 4000; x += step) pts.push([x, 60 + 140 * Math.abs(Math.sin(x / (900 + L * 300) + L)) + 60 * q() + L * 60, zf]); HILLS.push(pts); }
    const CLOUDS = []; for (let i = 0; i < 9; i++) CLOUDS.push([q(), 0.15 + q() * 0.5, 0.6 + q() * 0.8]);

    // ---- the camera: one continuous move, from eye level in the Red quarter up over the town ------------
    const SX = X(8) - ST / 2;                                  // the north-south street between columns 7 and 8
    const cam = spline([
      [0, [SX + 1, 1.7, TD + 34, SX - 1, 3.0, Z(1)]],
      [K.crane, [SX + 1, 2.4, TD + 14, SX - 1, 3.4, Z(1) - 20]],
      [K.crane + 1.6, [SX + 18, 55, TD + 70, SX - 10, 0, CZ]],
      [T(20) + 0.6, [CX + 120, 170, TD + 190, CX + 60, 0, CZ]],
      [T(20) + 2.6, [CX + 40, 215, TD + 215, CX + 30, 0, CZ - 4]],
      [T(22) + 0.3, [CX + 20, 206, TD + 205, CX + 30, 0, CZ - 2]],
      [t.end + 1.5, [CX + 0, 198, TD + 196, CX + 30, 0, CZ]],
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

    // ---- drawing passes ------------------------------------------------------------------------------------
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
    function drawGround(time) {
      for (let gx0 = -3600; gx0 < 3600 + TW; gx0 += 400) for (let gz0 = -3600; gz0 < 1200 + TD; gz0 += 400) poly([[gx0, 0, gz0], [gx0 + 401, 0, gz0], [gx0 + 401, 0, gz0 + 401], [gx0, 0, gz0 + 401]], fog('#9EC072', [gx0 + 200, 0, gz0 + 200]));
      HILLS.forEach((pts, L) => {                       // far hills, palest at the back
        const col = ['#8FA9A6', '#9BB4A8', '#A9BFA4'][2 - L];
        poly([...pts, [pts[pts.length - 1][0], -5, pts[0][2]], [pts[0][0], -5, pts[0][2]]], mix(col, HAZE, 0.45 - L * 0.1));
      });
      for (const [x, z, w, d, col] of FIELDS) poly([[x, 0, z], [x + w, 0, z], [x + w, 0, z + d], [x, 0, z + d]], fog(col, [x, 0, z]));
      // river, the full length of the view, with banks
      poly([[RX0 - 3, 0, -3600], [RX1 + 3, 0, -3600], [RX1 + 3, 0, 1200], [RX0 - 3, 0, 1200]], fog('#B9C48F', [RX0, 0, CZ]));
      poly([[RX0, 0, -3600], [RX1, 0, -3600], [RX1, 0, 1200], [RX0, 0, 1200]], fog('#4F8FB0', [RX0, 0, CZ]));
      for (let i = 0; i < 26; i++) { const z = -300 + ((i * 53 + time * 6) % 900), x = RX0 + 4 + ((i * 7) % 15);
        poly([[x, 0.01, z], [x + 5, 0.01, z], [x + 5, 0.01, z + 0.8], [x, 0.01, z + 0.8]], 'rgba(235,248,255,0.55)'); }
      // the town's streets
      poly([[-ST, 0, -ST], [RX0, 0, -ST], [RX0, 0, TD + 80], [-ST, 0, TD + 80]], fog('#8E8A86', [CX / 2, 0, CZ]));
      poly([[RX1, 0, -ST], [TW + ST, 0, -ST], [TW + ST, 0, TD + 80], [RX1, 0, TD + 80]], fog('#8E8A86', [CX * 1.5, 0, CZ]));
      for (let c = 0; c < COLS; c++) for (const xx of [X(c) - 1.6, X(c) + BL]) poly([[xx, 0.01, -ST], [xx + 1.6, 0.01, -ST], [xx + 1.6, 0.01, TD + ST], [xx, 0.01, TD + ST]], fog('#CFC6B6', [xx, 0, CZ]));
      for (let r = 0; r <= ROWS; r++) { const z = rowLine(r); poly([[RX0, 0.02, z - 3], [RX1, 0.02, z - 3], [RX1, 0.02, z + 3], [RX0, 0.02, z + 3]], fog('#B59F82', [RX0, 0, z]), 'rgba(60,45,35,0.4)', 1); }
    }
    function lotColour(L, time) {
      const washK = ramp(time, K.wash, 1.0), won = ramp(time, K.win + L.r * 0.35, 0.6);
      let col = mix('#9CC46E', ['#B9D99A', '#8FC4B0', '#B9D99A', '#8FC4B0', '#B9D99A'][L.r], washK * 0.7);
      return mix(col, '#EBCB6A', won * 0.8);
    }
    const focusDim = (r, time) => (r === 0 ? 0 : 0.4 * ramp(time, K.counts - 0.2, 0.35) * (1 - ramp(time, K.counts + 1.3, 0.4)));

    function frame(time) {
      setCam(time);
      g.clearRect(0, 0, W, H);
      drawSky(time);
      drawGround(time);
      // lots and their cast shadows
      for (const L of LOTS) {
        const x0 = X(L.c), z0 = Z(L.r), dark = focusDim(L.r, time);
        poly([[x0, 0.03, z0], [x0 + BL, 0.03, z0], [x0 + BL, 0.03, z0 + BL], [x0, 0.03, z0 + BL]], mix(fog(lotColour(L, time), [x0, 0, z0]), P.mid, dark));
        poly([[x0 + 2, 0.04, z0 + BL - 4], [x0 + BL - 2, 0.04, z0 + BL - 4], [x0 + BL - 2, 0.04, z0 + BL - 2.5], [x0 + 2, 0.04, z0 + BL - 2.5]], mix(fog('#E9E1CF', [x0, 0, z0]), P.mid, dark));   // a front path
      }
      for (const L of LOTS) {   // shadow: the house's outline thrown along the sun onto the ground
        const [x0, x1, z0, z1, h, rh] = L.box, zm = (z0 + z1) / 2, k = -1 / SUN[1];
        const pts = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]];
        for (const p of [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [x0, h + rh, zm], [x1, h + rh, zm]]) pts.push([p[0] + SUN[0] * p[1] * k, 0, p[2] + SUN[2] * p[1] * k]);
        pts.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
        const cr = (o, a, b) => (a[0] - o[0]) * (b[2] - o[2]) - (a[2] - o[2]) * (b[0] - o[0]), lo = [], hi = [];
        for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (const p of pts.slice().reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
        poly(lo.slice(0, -1).concat(hi.slice(0, -1)).map((p) => [p[0], 0.05, p[2]]), 'rgba(48,58,92,0.28)');
      }
      // the boundaries on the ground: across the Red quarter first, then on across the whole town
      const outline = ramp(time, K.wash, 0.8);
      const lineSeg = (z, xa, xb) => {
        if (xb - xa < 0.5) return;
        poly([[xa, 0.06, z - 1.6], [xb, 0.06, z - 1.6], [xb, 0.06, z + 1.6], [xa, 0.06, z + 1.6]], 'rgba(16,30,39,0.75)');
        poly([[xa, 0.07, z - 0.9], [xb, 0.07, z - 0.9], [xb, 0.07, z + 0.9], [xa, 0.07, z + 0.9]], '#FFFBF0');
      };
      const lineSpan = [];
      for (let k = 1; k < ROWS; k++) {
        const a = ramp(time, K.lines + (k - 1) * 0.18, 0.8, out); if (a <= 0) { lineSpan.push(null); continue; }
        let x0 = lerp(EAST, RED_W, a); x0 = lerp(x0, WEST, ramp(time, K.west + k * 0.1, 1.4));
        lineSeg(rowLine(k), x0, EAST); lineSpan.push([x0, a]);
      }
      if (outline > 0) { lineSeg(rowLine(0), WEST, lerp(WEST, EAST, outline)); lineSeg(rowLine(ROWS), WEST, lerp(WEST, EAST, outline));
        for (const x of [WEST, EAST]) poly([[x - 1.2, 0.06, rowLine(0)], [x + 1.2, 0.06, rowLine(0)], [x + 1.2, 0.06, lerp(rowLine(0), rowLine(ROWS), outline)], [x - 1.2, 0.06, lerp(rowLine(0), rowLine(ROWS), outline)]], '#FFFBF0', 'rgba(16,30,39,0.75)', 2); }

      // objects, far to near: houses, trees, people, curtains of light
      const objs = [];
      for (const L of LOTS) {
        const [x0, x1, z0, z1] = L.box; objs.push({ d: toCam([(x0 + x1) / 2, 4, (z0 + z1) / 2])[2], f: () => house(L, time) });
        if (L.tree) objs.push({ d: toCam([L.tree[0], 4, L.tree[1]])[2], f: () => tree(L.tree, focusDim(L.r, time)) });
        objs.push({ d: toCam([L.person[0], 1, L.person[1]])[2], f: () => voter(L, time) });
      }
      for (const tr of TREES) { const c = toCam([tr[0], 4, tr[1]]); if (c[2] > NEAR && Math.abs(c[0] / c[2]) < 1.2) objs.push({ d: c[2], f: () => tree(tr, 0) }); }
      lineSpan.forEach((s, i) => {   // the curtain of light rising from each new line, in short panels
        if (!s) return; const hgt = 9 * s[1] * (1 - 0.6 * ramp(time, K.crane + 1.2, 1.5)), z = rowLine(i + 1);
        for (let x = s[0]; x < EAST; x += 14) { const xb = Math.min(EAST, x + 14); objs.push({ d: toCam([(x + xb) / 2, 2, z])[2], f: () => curtain(x, xb, z, hgt, s[1]) }); }
      });
      objs.sort((a, b) => b.d - a.d).forEach((o) => { if (o.d > NEAR) o.f(); });

      // the lens: warm light from the sun's side, a vignette
      const lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(255,200,130,0.12)'); lg.addColorStop(0.6, 'rgba(255,200,130,0)');
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.1); vg.addColorStop(0, 'rgba(16,30,39,0)'); vg.addColorStop(1, 'rgba(16,30,39,0.38)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      overlay(time);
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
    function voter(L, time) {
      const [x, z] = L.person, c = toCam([x, 0, z]); if (c[2] < NEAR) return;
      const s = proj(c), hm = lerp(1.75, 6.5, clamp((C.p[1] - 2) / 120));   // people grow with height, so they stay readable
      const hpx = (hm / c[2]) * F; if (hpx < 3) return;
      g.fillStyle = 'rgba(40,46,80,0.25)'; g.beginPath(); g.ellipse(s[0] + hpx * 0.12, s[1], hpx * 0.2, hpx * 0.05, 0, 0, 7); g.fill();
      person(s[0], s[1], hpx, { coat: L.party === 'A' ? P.ochre : P.terra, skin: L.skin, hair: L.hair, sway: Math.sin(time * 1.2 + L.ph), dark: focusDim(L.r, time), long: L.long });
    }
    function curtain(xa, xb, z, hgt, a) {
      const p0 = toCam([xa, 0, z]), p1 = toCam([xb, 0, z]); if (p0[2] < NEAR || p1[2] < NEAR) return;
      const b0 = proj(p0), b1 = proj(p1), t0 = proj(toCam([xa, hgt, z])), t1 = proj(toCam([xb, hgt, z]));
      const gr = g.createLinearGradient(0, (b0[1] + b1[1]) / 2, 0, (t0[1] + t1[1]) / 2);
      gr.addColorStop(0, `rgba(255,250,232,${0.75 * a})`); gr.addColorStop(1, 'rgba(255,250,232,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(...b0); g.lineTo(...b1); g.lineTo(...t1); g.lineTo(...t0); g.closePath(); g.fill();
    }

    // ---- words and results: few, large, placed in the scene ----------------------------------------------------
    const text = (s, css) => { const e = SW.html('div', { 'data-text': '', text: s }, layer); Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0 }, css); return e; };
    const title = text('Cracking', { left: '96px', top: '72px', font: `600 76px var(--font-display)`, color: '#FFF8EA', textShadow: '0 2px 18px rgba(16,30,39,0.6)' });
    const chips = [0, 1, 2, 3, 4].map(() => {
      const e = SW.html('div', { 'data-text': '' }, layer);
      Object.assign(e.style, { position: 'absolute', left: 0, top: 0, opacity: 0, display: 'flex', alignItems: 'center', gap: '14px', padding: '8px 18px 8px 14px',
        background: 'rgba(16,30,39,0.86)', borderRadius: '40px', font: '600 44px var(--font-data)', color: P.paper, boxShadow: '0 6px 16px rgba(0,0,0,0.3)' });
      const seat = SW.html('span', {}, e); Object.assign(seat.style, { width: '40px', height: '40px', borderRadius: '50%', background: P.ochre, boxShadow: '0 0 0 3px #FFF4D8 inset', display: 'inline-block' });
      const a = SW.html('span', { text: '6' }, e); a.style.color = P.ochre; SW.html('span', { text: '–' }, e);
      const b = SW.html('span', { text: '4' }, e); b.style.color = '#E5826B';
      return { e, seat };
    });
    const res = SW.html('div', { 'data-text': '' }, layer);
    Object.assign(res.style, { position: 'absolute', left: '96px', top: '64px', opacity: 0, padding: '22px 34px', background: 'rgba(16,30,39,0.9)', borderRadius: '10px', font: '500 52px var(--font-text)', color: P.paper, lineHeight: 1.35 });
    res.innerHTML = `<div>Votes <b style="color:${P.ochre}">60%</b> · <b style="color:#E5826B">40%</b></div><div>Seats <b style="color:${P.ochre}">5</b> · <b style="color:#E5826B">0</b></div>`;
    function overlay(time) {
      const to = ramp(time, T(18), 0.5) * (1 - ramp(time, K.crane, 0.5));
      title.style.opacity = to.toFixed(3); title.style.transform = `translateY(${((1 - to) * 14).toFixed(1)}px)`;
      chips.forEach((c, r) => {
        const at = r === 0 ? K.counts : K.counts + 1.5 + (r - 1) * 0.3, o = ramp(time, at, 0.35, out);
        const pc = toCam([EAST + 8, 0, Z(r) + BL / 2]);
        if (o <= 0 || pc[2] < NEAR) { c.e.style.opacity = 0; return; }
        const s = proj(pc), pop = 1 + 0.06 * settle(time - at - 0.35);
        c.e.style.opacity = o.toFixed(3); c.e.style.transform = `translate(${Math.min(s[0], 1620).toFixed(1)}px, ${(s[1] - 40).toFixed(1)}px) scale(${pop.toFixed(3)})`;
        const k = ramp(time, K.win + r * 0.35, 0.4, out); c.seat.style.transform = `scale(${k.toFixed(3)})`; c.seat.style.opacity = k.toFixed(3);
      });
      const ro = ramp(time, K.result, 0.5, out); res.style.opacity = ro.toFixed(3); res.style.transform = `translateY(${((1 - ro) * 16).toFixed(1)}px)`;
    }

    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: t.end - t.start + 1.5, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();
