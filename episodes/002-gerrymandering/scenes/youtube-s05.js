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
