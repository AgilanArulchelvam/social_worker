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
