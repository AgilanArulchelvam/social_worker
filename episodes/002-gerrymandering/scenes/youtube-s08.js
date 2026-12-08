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
