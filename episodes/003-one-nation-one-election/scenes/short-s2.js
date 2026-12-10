// GENERATED from scenes/portrait.js by build-portrait.mjs: edit portrait.js, not this file.
window.SW_FMT = 'short-s2';
// Episode 003, portrait scenes for the three Reels and three Shorts (script v1, storyboards approved 9 Dec 2026).
// Portrait cuts of the approved YouTube look (scenes/youtube.js): same palette, India map, voter, study card,
// hypothetical calendar, parliament, pillars. 1080 x 1920; text >= 56 px inside x 120-888, y 288-1248, and in the
// Shorts above the burned captions (from y 1063). No convention sentence on maps (D7). Faceless figures only.
// Built into scenes/<format>.js by scenes/build-portrait.mjs, which sets window.SW_FMT first.
(function () {
  const SW = window.SW, FMT = window.SW_FMT;
  const P = { mid: '#101E27', mid2: '#17303D', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', green: '#5E9C6B',
    amber: '#E0A43A', blue: '#5B8FC9', cream: '#FFF6E4', ink: '#1E2A33' };
  const W = 1080, H = 1920, L = 120, TW = 768;
  const must = (ok, msg) => { if (!ok) throw new Error('episode 003 portrait: ' + msg); };
  const RATIFIED = ['Assam', 'Bihar', 'Andhra Pradesh', 'Madhya Pradesh', 'Manipur', 'Meghalaya', 'Arunachal Pradesh'];   // C7

  // ---- maths ----
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const io = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const out = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const back = (x) => { x = clamp(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const ramp = (t, a, d, e = io) => e((t - a) / d);
  const lerp = (a, b, k) => a + (b - a) * k;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgba = (h, a) => `rgba(${hex(h).join(',')},${clamp(a).toFixed(3)})`;
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };

  // ---- frame: grain, vignette, canvas, text ----
  let GRAIN = null;
  function grain() {
    if (GRAIN) return GRAIN;
    GRAIN = document.createElement('canvas'); GRAIN.width = W + 128; GRAIN.height = H + 128;
    const gg = GRAIN.getContext('2d'), im = gg.createImageData(GRAIN.width, GRAIN.height), q = SW.rng(SW.seed('grain-003p'));
    for (let i = 0; i < im.data.length; i += 4) { const v = (q() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    gg.putImageData(im, 0, 0); return GRAIN;
  }
  function finish(g, time, vig = 0.45, gr = 0.06) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const vg = g.createRadialGradient(W / 2, H * 0.42, W * 0.5, W / 2, H * 0.45, H * 0.85);
    vg.addColorStop(0, 'rgba(16,30,39,0)'); vg.addColorStop(1, `rgba(16,30,39,${vig})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.globalAlpha = gr; g.drawImage(grain(), -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1;
  }
  function setup(layer, t) {
    const c = SW.html('canvas', { width: W, height: H }, layer); Object.assign(c.style, { position: 'absolute', left: 0, top: 0 });
    const list = [];
    const add = (html, css, a, b = 1e9) => {
      const e = SW.html('div', { 'data-text': '' }, layer);
      Object.assign(e.style, { position: 'absolute', left: L + 'px', width: TW + 'px', textAlign: 'center', whiteSpace: 'normal', lineHeight: '1.12',
        opacity: 0, font: '700 60px var(--font-text)', color: P.cream, textShadow: '0 3px 18px rgba(16,30,39,0.9)' }, css);
      e.innerHTML = html; list.push({ e, a, b }); return e;
    };
    const update = (time) => { for (const x of list) {
      const o = ramp(time, x.a, 0.45, out) * (1 - ramp(time, x.b, 0.4));
      x.e.style.opacity = o.toFixed(3); x.e.style.transform = `translateY(${((1 - ramp(time, x.a, 0.6, out)) * 18).toFixed(1)}px)`; } };
    return { T: (n) => t.p(n) - t.start, END: t.end - t.start + 1.2, g: c.getContext('2d'), tx: { add, update } };
  }
  const run = (tl, t, END, frame) => { const tick = { v: 0 }; tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start); };
  const TITLE = (top, css) => Object.assign({ top: top + 'px', font: '700 72px var(--font-display)' }, css || {});
  const BODY = (top, css) => Object.assign({ top: top + 'px', font: '600 58px var(--font-text)' }, css || {});
  const SRC = (top = 930, css) => Object.assign({ top: top + 'px', font: '500 56px var(--font-text)', color: 'rgba(232,223,204,0.86)', textShadow: '0 2px 12px rgba(16,30,39,0.8)' }, css || {});
  const countUp = (e, time, a, d, n, tail) => { const k = clamp((time - a) / d); e.textContent = Math.round(n * out(k)) + tail; };
  const INKT = { color: P.ink, textShadow: 'none' };

  // ---- backgrounds ----
  function nightBg(g) { g.setTransform(1, 0, 0, 1, 0, 0); const b = g.createRadialGradient(W / 2, H * 0.4, 100, W / 2, H * 0.45, 1400); b.addColorStop(0, '#1B3241'); b.addColorStop(1, P.mid); g.fillStyle = b; g.fillRect(0, 0, W, H); }
  function paperBg(g, tint = '#D8CBAE') {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const dk = g.createLinearGradient(0, 0, W, H); dk.addColorStop(0, mix(tint, '#FFFFFF', 0.12)); dk.addColorStop(1, mix(tint, '#000000', 0.14)); g.fillStyle = dk; g.fillRect(0, 0, W, H);
    const lp = g.createRadialGradient(W * 0.25, 0, 80, W * 0.25, 0, 1700); lp.addColorStop(0, 'rgba(255,240,205,0.45)'); lp.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = lp; g.fillRect(0, 0, W, H);
  }
  function dust(g, time, seed, n, area, col) {
    const q = SW.rng(SW.seed(seed));
    for (let i = 0; i < n; i++) { const x0 = q() * area[2], y0 = q() * area[3], sp = 6 + q() * 10, ph = q() * 6.28, r = 0.8 + q() * 2.2;
      g.fillStyle = rgba(col, 0.25 + 0.35 * Math.abs(Math.sin(time * 0.8 + ph))); g.beginPath(); g.arc(area[0] + ((x0 + time * sp) % area[2]), area[1] + y0 + Math.sin(time * 0.6 + ph) * 14, r, 0, 7); g.fill(); }
  }

  // ---- India (as in the approved look) ----
  let INDIA = null;
  function india() {
    if (INDIA) return INDIA;
    const D = SW.data.india;
    INDIA = { states: Object.fromEntries(Object.entries(D.states).map(([n, s]) => [n, { p: new Path2D(s.d), c: s.c }])),
      neighbours: Object.values(D.neighbours).map((d) => new Path2D(d)), disputed: D.disputed.map((a) => new Path2D(a.d)) };
    INDIA.all = new Path2D(); for (const s of Object.values(INDIA.states)) INDIA.all.addPath(s.p);
    for (const n of RATIFIED) must(INDIA.states[n], 'no state ' + n);
    const hc = document.createElement('canvas'); hc.width = hc.height = 12; const hg = hc.getContext('2d');
    hg.strokeStyle = 'rgba(232,223,204,0.55)'; hg.lineWidth = 1.4; hg.beginPath(); hg.moveTo(0, 12); hg.lineTo(12, 0); hg.stroke(); INDIA.hatch = hc;
    return INDIA;
  }
  function mapXf(cx, cy, s, tilt = 1, skew = 0) {
    const [bw, bh] = SW.data.india.box; const a = s, d = s * tilt, c = skew * s, e = cx - (bw / 2) * a - (bh / 2) * c, f = cy - (bh / 2) * d;
    return { m: [a, 0, c, d, e, f], pt: (x, y) => [a * x + c * y + e, d * y + f], s };
  }
  function drawIndia(g, X, o = {}) {
    const I = india(), { fill, neighbours = true, lift = 0 } = o;
    g.save(); g.setTransform(...X.m);
    if (neighbours) { g.fillStyle = 'rgba(232,223,204,0.07)'; g.strokeStyle = 'rgba(232,223,204,0.16)'; g.lineWidth = 1.3 / X.s; for (const p of I.neighbours) { g.fill(p); g.stroke(p); } }
    if (lift) { g.save(); g.translate(0, lift / X.s); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fill(I.all); g.restore(); }
    for (const [n, s] of Object.entries(I.states)) { g.fillStyle = fill ? fill(n) : P.mid2; g.fill(s.p); }
    g.strokeStyle = 'rgba(232,223,204,0.55)'; g.lineWidth = 1.3 / X.s; g.lineJoin = 'round'; for (const s of Object.values(I.states)) g.stroke(s.p);
    g.fillStyle = g.createPattern(I.hatch, 'repeat'); g.globalAlpha = 0.6; for (const p of I.disputed) g.fill(p);
    g.globalAlpha = 1; g.setLineDash([6 / X.s, 5 / X.s]); g.strokeStyle = 'rgba(232,223,204,0.7)'; for (const p of I.disputed) g.stroke(p);
    g.restore();
  }
  const SMALL = ['Lakshadweep', 'Andaman and Nicobar', 'Chandigarh', 'Puducherry', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa'];
  function stateLights(g, X, a, col = '#FFD58A') {
    const I = india();
    for (const n of Object.keys(I.states)) { if (SMALL.includes(n)) continue; const [x, y] = X.pt(...I.states[n].c);
      const gl = g.createRadialGradient(x, y, 0, x, y, 26); gl.addColorStop(0, rgba(col, a)); gl.addColorStop(1, rgba(col, 0)); g.fillStyle = gl; g.fillRect(x - 26, y - 26, 52, 52); }
  }
  // small calendar cards standing on states, sliding to one shared date (approved Scene 2)
  function calCard(g, x, y, s, a) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-15, -34, 36, 40); g.fillStyle = '#F4ECDB'; g.fillRect(-18, -38, 36, 40); g.fillStyle = P.terra; g.fillRect(-18, -38, 36, 10);
    g.fillStyle = 'rgba(30,30,30,0.35)'; for (let i = 0; i < 3; i++) g.fillRect(-12 + i * 9, -22, 6, 6); g.restore(); }
  function cardsToOne(g, X, k, time, shown = 1) {
    const I = india(), names = Object.keys(I.states).filter((n) => !SMALL.includes(n)), [tx, ty] = X.pt(520, 560);
    names.forEach((n, i) => { const pop = clamp((shown * names.length - i) / 1.5); if (pop <= 0) return; const [x, y] = X.pt(...I.states[n].c); const kk = clamp(k * 1.4 - (i / names.length) * 0.4);
      const a = (i / names.length) * 6.283 + time * 0.2, rx = tx + Math.cos(a) * 150 * kk, ry = ty + Math.sin(a) * 90 * kk;
      calCard(g, lerp(x, rx, io(kk)), lerp(y, ry, io(kk)), 1.1 * back(pop), 1); });
    if (k > 0.6) { const a = ramp(k, 0.6, 0.4); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(tx - 66, ty - 76, 140, 150); g.fillStyle = '#F4ECDB'; g.fillRect(tx - 72, ty - 82, 144, 150);
      g.fillStyle = P.ochre; g.fillRect(tx - 72, ty - 82, 144, 34); g.strokeStyle = P.terra; g.lineWidth = 6; g.beginPath(); g.arc(tx, ty + 10, 30, 0, 7); g.stroke(); g.restore(); }
  }

  // ---- people and objects (generic, faceless) ----
  function figure(g, x, y, h, coat, o = {}) {
    const u = h / 100, sw = o.step || 0, arm = o.arm || 0;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(20,20,30,0.25)'; g.beginPath(); g.ellipse(h * 0.08, 0, h * 0.2, h * 0.04, 0, 0, 7); g.fill();
    g.lineCap = 'round'; g.strokeStyle = '#2E3640'; g.lineWidth = 9 * u;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5 * u, -44 * u); g.lineTo(s * 6 * u + Math.sin(sw) * s * 7 * u, -2 * u); g.stroke(); }
    g.fillStyle = coat; g.beginPath(); g.moveTo(-15 * u, -76 * u); g.quadraticCurveTo(0, -82 * u, 15 * u, -76 * u); g.lineTo(17 * u, -40 * u); g.lineTo(-17 * u, -40 * u); g.closePath(); g.fill();
    g.strokeStyle = mix(coat, '#000000', 0.25); g.lineWidth = 7.5 * u;
    g.beginPath(); g.moveTo(-14 * u, -72 * u); g.lineTo(-17 * u, -44 * u); g.stroke();
    g.beginPath(); g.moveTo(14 * u, -72 * u); g.lineTo(lerp(17, 34, arm) * u, lerp(-44, -66, arm) * u); g.stroke();
    g.fillStyle = '#B57A55'; g.beginPath(); g.ellipse(0, -90 * u, 9.5 * u, 10.5 * u, 0, 0, 7); g.fill();
    g.fillStyle = '#2A211C'; g.beginPath(); g.ellipse(0, -95 * u, 10 * u, 6.5 * u, 0, Math.PI, 2 * Math.PI); g.fill();
    g.restore();
  }
  function ballotBox(g, x, y, s, col, tint = 0) {
    g.save(); g.translate(x, y); g.scale(s, s); const c = tint ? mix(col, tint, 0.5) : col;
    g.fillStyle = 'rgba(20,20,30,0.3)'; g.beginPath(); g.ellipse(10, 4, 110, 18, 0, 0, 7); g.fill();
    g.fillStyle = mix(c, '#000000', 0.25); g.beginPath(); g.moveTo(-90, -150); g.lineTo(-60, -180); g.lineTo(120, -180); g.lineTo(90, -150); g.closePath(); g.fill();
    g.fillStyle = c; g.fillRect(-90, -150, 180, 150);
    g.fillStyle = mix(c, '#000000', 0.4); g.beginPath(); g.moveTo(90, -150); g.lineTo(120, -180); g.lineTo(120, -30); g.lineTo(90, 0); g.closePath(); g.fill();
    g.fillStyle = '#1C1B1A'; g.fillRect(-20, -172, 70, 8); g.restore();
  }
  function tick(g, x, y, col, k) { if (k <= 0) return; g.fillStyle = '#FBF6EA'; g.fillRect(x - 46, y - 60, 92, 110); g.strokeStyle = col; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x - 4, y + 18 * clamp(k * 2)); if (k > 0.5) g.lineTo(x + 26, y - 24 * clamp(k * 2 - 1)); g.stroke(); }
  // the voter's street: hazy generic buildings, the booth, two boxes, the voter
  function street(g, time, o) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#F3E6CC'); sky.addColorStop(1, '#D9C7A4'); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 420);
    for (let i = 0; i < 6; i++) { const x = i * 200 - 40, h = 380 + ((i * 97) % 200); g.fillStyle = mix(['#E3CDA8', '#D9BE9A', '#E8D6B7'][i % 3], '#F3E6CC', 0.45); g.fillRect(x, 1000 - h, 190, h);
      g.fillStyle = 'rgba(90,70,50,0.18)'; for (let w = 0; w < 3; w++) for (let r = 0; r < 3; r++) g.fillRect(x + 26 + w * 56, 1000 - h + 40 + r * 90, 28, 46); }
    g.fillStyle = '#C9B48E'; g.fillRect(0, 1000, W, H);
    g.fillStyle = '#7A6852'; g.fillRect(150, 520, 780, 22); g.fillRect(150, 542, 16, 760); g.fillRect(914, 542, 16, 760);
    ballotBox(g, 330, 1300, 1.05, '#4F6A78', o.tint); ballotBox(g, 750, 1300, 1.05, '#4F6A78', o.tint);
    tick(g, 330, 1020, P.ochre, o.m1 || 0); tick(g, 750, 1020, o.same ? P.ochre : P.blue, o.m2 || 0);
    figure(g, o.vx == null ? 540 : o.vx, 1420, 560, '#8A7BA8', { arm: o.arm || 0, step: o.step || 0 });
    for (let i = 0; i < 3; i++) { const k = o.banners ? ramp(time, o.banners + i * 0.4, 1.0, out) : 0; if (k <= 0) continue;
      g.fillStyle = rgba(P.terra, 0.9); g.fillRect(60 + i * 330, 320 + (i % 2) * 40, 300, 170 * k);
      g.fillStyle = 'rgba(255,246,228,0.85)'; g.fillRect(90 + i * 330, 360 + (i % 2) * 40, 240, 22 * k); g.fillRect(90 + i * 330, 400 + (i % 2) * 40, 170, 16 * k); }
  }
  function card(g, x, y, w, h, col, a = 1) { g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 14, y + 18, w, h); g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, 16); g.fill(); g.restore(); }
  function stamp(g, x, y, w, col, k, rot = -0.08, h = 112) { if (k <= 0) return; const s = lerp(1.6, 1, out(k)); g.save(); g.globalAlpha = clamp(k * 2); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    g.strokeStyle = col; g.lineWidth = 7; g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); }
  function parliament(g, time) {   // generic domed civic building at dusk; not a likeness
    g.setTransform(1, 0, 0, 1, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#13263A'); sky.addColorStop(0.6, '#5A4A5E'); sky.addColorStop(0.75, '#C08060'); sky.addColorStop(1, '#2A2630'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const gy = 1440, s = 0.62 + time * 0.002; g.fillStyle = '#2A2630'; g.fillRect(0, gy, W, H - gy);
    for (const side of [-1, 1]) { const px = W / 2 + side * 430, hgt = 300; g.fillStyle = '#121016'; g.fillRect(px - 5, gy + 60 - hgt, 10, hgt);
      const lg = g.createRadialGradient(px, gy + 60 - hgt, 2, px, gy + 60 - hgt, 70); lg.addColorStop(0, 'rgba(255,214,150,0.95)'); lg.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = lg; g.fillRect(px - 90, gy - hgt - 30, 180, 180); }
    g.save(); g.translate(W / 2, gy); g.scale(s, s);
    g.fillStyle = '#2A2A33'; g.fillRect(-760, -120, 1520, 120); g.fillStyle = '#3A3640'; g.fillRect(-700, -310, 1400, 190);
    g.fillStyle = '#4C4650'; for (let i = 0; i < 36; i++) g.fillRect(-680 + i * 38.5, -295, 14, 170);
    g.fillStyle = '#2E2B35'; g.fillRect(-720, -330, 1440, 24); g.beginPath(); g.ellipse(0, -330, 220, 150, 0, Math.PI, 2 * Math.PI); g.fillStyle = '#3C3742'; g.fill();
    g.fillStyle = 'rgba(255,205,130,0.75)'; for (let i = 0; i < 18; i++) g.fillRect(-660 + i * 77, -200, 16, 40); g.restore();
  }
  function pillars(g, time, rise, lit) {
    nightBg(g); const hz = g.createLinearGradient(0, 1100, 0, H); hz.addColorStop(0, 'rgba(232,223,204,0.08)'); hz.addColorStop(1, 'rgba(232,223,204,0)'); g.fillStyle = hz; g.fillRect(0, 1100, W, 820);
    [0, 1, 2].forEach((i) => { const k = ramp(time, rise + i * 0.5, 1.0, back); if (k <= 0) return; const x = 260 + i * 280, h = 560 * clamp(k, 0, 1.1), base = 1180;
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 16, base, 110, 22, 0, 0, 7); g.fill();
      const lk = ramp(time, Array.isArray(lit) ? lit[i] : lit, 1.2), pg = g.createLinearGradient(x - 70, 0, x + 70, 0); pg.addColorStop(0, mix('#CFC3AA', '#FFF4DC', lk * 0.5)); pg.addColorStop(1, '#6E6658');
      g.fillStyle = pg; g.fillRect(x - 62, base - h, 124, h); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let f = 0; f < 4; f++) g.fillRect(x - 50 + f * 30, base - h + 26, 8, h - 52);
      g.fillStyle = '#E2D7BF'; g.fillRect(x - 86, base - h - 28, 172, 30); g.fillRect(x - 86, base - 20, 172, 24); });
    dust(g, time, 'pillars-p', 60, [0, 300, W, 1000], '#FFF2D0');
  }
  // blue research card (approved Scene 9)
  function studyCard(g, time, a0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0C1820'; g.fillRect(0, 0, W, H);
    const lt = g.createRadialGradient(W / 2, H * 0.4, 60, W / 2, H * 0.4, 1100); lt.addColorStop(0, 'rgba(120,170,230,0.28)'); lt.addColorStop(1, 'rgba(120,170,230,0)'); g.fillStyle = lt; g.fillRect(0, 0, W, H);
    const k = ramp(time, a0, 0.8, out); if (k > 0) card(g, 80, lerp(2000, 250, k), 920, 1020, '#2D5C8F'); }
  // hypothetical timeline 2029-2034 (approved Scene 12, redrawn for portrait): one bar per government,
  // token standing on its bar, years on an axis below
  const YX = (y) => 150 + (y - 2029) * 156, R1 = 900, R2 = 1020, BAR = 56, AX = 1120;
  function yearsCal(g) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#16232C'; g.fillRect(0, 0, W, H);
    const lp = g.createRadialGradient(540, 900, 50, 540, 900, 1100); lp.addColorStop(0, 'rgba(255,214,150,0.16)'); lp.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = lp; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(232,223,204,0.5)'; g.fillRect(YX(2029), AX, YX(2034) - YX(2029), 4);
    g.font = '700 44px Inter Variable'; g.textAlign = 'center';
    for (let y = 2029; y <= 2034; y++) { g.fillStyle = 'rgba(232,223,204,0.5)'; g.fillRect(YX(y) - 2, AX - 14, 4, 32); g.fillStyle = P.cream; g.fillText(String(y), YX(y), AX + 70); }
    g.textAlign = 'left';
  }
  function termBar(g, row, a, b, col, k = 1, dashed = false) {
    const x0 = YX(a), w = (YX(b) - x0) * clamp(k); if (w <= 0) return;
    if (dashed) { g.setLineDash([16, 12]); g.strokeStyle = rgba(col, 0.7); g.lineWidth = 4; g.strokeRect(x0, row, w, BAR); g.setLineDash([]); return; }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0 + 6, row + 8, w, BAR); g.fillStyle = col; g.fillRect(x0, row, w, BAR);
  }
  function token(g, x, y, col, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(6, 6, 40, 12, 0, 0, 7); g.fill();
    g.fillStyle = col; g.fillRect(-30, -86, 60, 86); g.beginPath(); g.ellipse(0, -86, 30, 11, 0, 0, 7); g.fill(); g.restore(); }
  // Sweden / South Africa outlines (visuals/data/places.js)
  function place(name) { const p = SW.data.places.places[name]; must(p, 'no place ' + name); return { p: new Path2D(p.d), box: p.box }; }
  function drawPlace(g, pl, cx, cy, w, fill, lift = 0) { const s = w / pl.box[0]; g.save(); g.translate(cx - w / 2, cy - (pl.box[1] * s) / 2 - lift); g.scale(s, s);
    g.fillStyle = fill; g.fill(pl.p); g.strokeStyle = 'rgba(255,246,228,0.85)'; g.lineWidth = 1.6 / s; g.stroke(pl.p); g.restore(); }
  function ballotPaper(g, x, y, col, k, rot) { if (k <= 0) return; g.save(); g.translate(x, lerp(-200, y, clamp(k, 0, 1.2))); g.rotate(rot);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-50, -66, 110, 146); g.fillStyle = col; g.fillRect(-55, -72, 110, 146);
    g.fillStyle = 'rgba(30,30,30,0.25)'; for (let i = 0; i < 5; i++) g.fillRect(-38, -48 + i * 24, 76, 7); g.restore(); }

  // ======================================================================================================
  const B = {};   // B[format][scene id] = builder

  // ---- Reel 1: the 21% finding ----
  B.reel = {
    s01_hook(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('CAN THE DATE CHANGE THE WINNER?', TITLE(300, INKT), 0.3);
      run(tl, t, END, (time) => { const d = ramp(time, 0.8, 0.7, back);
        street(g, time, { m1: 1, m2: 1, same: true, tint: ramp(time, 1.6, 1.2) > 0 ? '#D1A957' : 0 });
        if (d > 0) { g.save(); g.translate(540, lerp(-200, 1320, clamp(d, 0, 1.1))); g.scale(2.4, 2.4); calCard(g, 0, 0, 1, 1); g.restore(); }
        finish(g, time, 0.3); tx.update(time); }); },
    s02_context(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('NATIONAL + STATE ELECTIONS TOGETHER?', TITLE(300), 0.3);
      run(tl, t, END, (time) => { nightBg(g); const X = mapXf(540, 1020, 0.82, 0.9, -0.08); const cool = ramp(time, T(3), 1.5);
        drawIndia(g, X, { lift: 8, fill: () => mix(P.mid2, '#2C5568', cool * 0.7) }); cardsToOne(g, X, ramp(time, T(2) + 0.3, 2.4), time);
        finish(g, time); tx.update(time); }); },
    s03_finding(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t); const a = T(4);
      tx.add('JOURNAL OF COMPARATIVE ECONOMICS · DEC 2025', BODY(320, { font: '700 56px var(--font-text)', color: '#DCE8F6' }), a + 0.5);
      const num = tx.add('0% HIGHER PROBABILITY', TITLE(500, { font: '700 104px var(--font-display)' }), a + 1.4);
      tx.add('of the same party winning across national and state tiers', BODY(740, { font: '500 56px var(--font-text)', color: '#DCE8F6' }), a + 2.0);
      tx.add('Source: J. Comparative Economics, 2025', SRC(905), a + 0.8);
      run(tl, t, END, (time) => { countUp(num, time, a + 1.4, 1.6, 21, '% HIGHER PROBABILITY'); const z = 1 + Math.max(0, time - a) * 0.004; g.setTransform(z, 0, 0, z, 540 * (1 - z), 760 * (1 - z)); studyCard(g, time, a); g.setTransform(1, 0, 0, 1, 0, 0); const gl = ramp(time, a + 1.4, 0.5); if (gl > 0) { g.globalCompositeOperation = 'lighter'; const r = g.createRadialGradient(540, 600, 20, 540, 600, 600); r.addColorStop(0, `rgba(160,200,255,${0.16 * gl})`); r.addColorStop(1, 'rgba(160,200,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
        finish(g, time); tx.update(time); }); },
    s04_payoff(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('A RESEARCH FINDING, NOT A FORECAST', TITLE(300, { color: '#F4D7A0' }), T(6), T(7) - 0.2);
      tx.add('FULL DOCUMENTARY ON YOUTUBE', TITLE(560), T(7));
      run(tl, t, END, (time) => {
        if (time < T(7)) { street(g, time, { m1: ramp(time, T(5) + 0.3, 0.6, out), m2: ramp(time, T(5) + 1.2, 0.6, out), arm: ramp(time, T(5), 0.4) });
          g.fillStyle = `rgba(16,30,39,${0.55 * ramp(time, T(6), 0.5)})`; g.fillRect(0, 0, W, H); }
        else { nightBg(g); drawIndia(g, mapXf(540, 1150, 0.62, 0.88, -0.08), { lift: 8, fill: () => '#2C4A58' }); }
        finish(g, time, 0.35); tx.update(time); }); },
  };

  // ---- Reel 2: a government falls (hypothetical, C25) ----
  B['reel-r2'] = {
    s01_hook(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('HYPOTHETICAL', BODY(300, { font: '800 56px var(--font-text)', color: P.amber, letterSpacing: '0.1em' }), 0.2);
      tx.add('ELECTED FOR 5 YEARS', TITLE(400), T(1), T(2));
      tx.add('GONE AFTER 2', TITLE(400, { color: '#E5826B' }), T(2));
      run(tl, t, END, (time) => { const fall = time > T(2) ? ramp(time, T(2), 0.5, out) : 0, sh = fall > 0 && fall < 1 ? Math.sin(time * 80) * 8 * (1 - fall) : 0;
        yearsCal(g); g.translate(0, sh);
        termBar(g, R1, 2029, 2034, '#8FB3C9', ramp(time, T(1), 1.2), true);
        termBar(g, R1, 2029, time > T(2) ? 2031 : 2034, '#4F6A78', time > T(2) ? 1 : ramp(time, T(1), 1.2));
        token(g, YX(2029) + 50, R1, '#6E8C9C', fall * 1.5);
        finish(g, time); tx.update(time); }); },
    s02_rule(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('HYPOTHETICAL', BODY(300, { font: '800 56px var(--font-text)', color: P.amber, letterSpacing: '0.1em' }), 0.2);
      tx.add('GONE AFTER 2', TITLE(400, { color: '#E5826B' }), 0.1, T(4) - 0.2);
      tx.add('FRESH ELECTION: ONLY FOR THE REST OF THE TERM', TITLE(390, { font: '700 64px var(--font-display)' }), T(4), T(5) - 0.1);
      tx.add('REMAINING TERM ≈ 3 YEARS', TITLE(400, { color: P.amber }), T(5));
      tx.add('Source: PRS', SRC(665), T(4));
      run(tl, t, END, (time) => { yearsCal(g);
        termBar(g, R1, 2029, 2034, '#8FB3C9', 1, true); termBar(g, R1, 2029, 2031, '#4F6A78'); token(g, YX(2029) + 50, R1, '#6E8C9C', 1.5);
        termBar(g, R2, 2031, 2034, P.ochre, ramp(time, T(4) + 0.8, 1.6));
        const f = ramp(time, T(4), 0.5, back); if (f > 0) token(g, YX(2031) + 50, lerp(600, R2, clamp(f)), P.amber, 0);
        finish(g, time); tx.update(time); }); },
    s03_question(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('ANOTHER ELECTION, SOONER', TITLE(400), 0.3);
      run(tl, t, END, (time) => { yearsCal(g);
        termBar(g, R1, 2029, 2034, '#8FB3C9', 1, true); termBar(g, R1, 2029, 2031, '#4F6A78'); token(g, YX(2029) + 50, R1, '#6E8C9C', 1.5);
        termBar(g, R2, 2031, 2034, P.ochre); token(g, YX(2031) + 50, R2, P.amber, 0);
        const p = 0.5 + 0.5 * Math.sin(time * 4); g.strokeStyle = rgba(P.terra, 0.5 + 0.5 * p); g.lineWidth = 8; g.beginPath(); g.arc(YX(2034), AX, 44 + p * 10, 0, 7); g.stroke();
        const b = ramp(time, 0.8, 0.6, back); if (b > 0) ballotBox(g, YX(2034) - 10, R2 - 12, 0.5 * b, '#5B7F95');
        finish(g, time); tx.update(time); }); },
    s04_payoff(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('PROTECTING THE PEOPLE\'S CHOICE', TITLE(320), T(7), T(8) - 0.2);
      tx.add('FULL DOCUMENTARY ON YOUTUBE', TITLE(320), T(8));
      run(tl, t, END, (time) => { yearsCal(g);
        termBar(g, R1, 2029, 2034, '#8FB3C9', 1, true); termBar(g, R1, 2029, 2031, '#4F6A78'); token(g, YX(2029) + 50, R1, '#6E8C9C', 1.5);
        termBar(g, R2, 2031, 2034, P.ochre); token(g, YX(2031) + 50, R2, P.amber, 0);
        g.fillStyle = `rgba(22,35,44,${0.45 * ramp(time, T(8), 0.6)})`; g.fillRect(0, 0, W, H); finish(g, time); tx.update(time); }); },
  };

  // ---- Reel 3: it happened before (C8-C10), the approved timeline turned vertical ----
  function vTimeline(g, time, K) {
    paperBg(g); const LS = 330, SA = 750, Y0 = 660, DY = 90, apart = ramp(time, K.apart || 1e9, 2.0) * 40;
    for (const x of [LS - apart, SA + apart]) { g.fillStyle = 'rgba(60,40,20,0.22)'; g.fillRect(x - 6, 590, 24, 1400); g.fillStyle = '#F1E7D1'; g.fillRect(x - 12, 580, 24, 1400 * ramp(time, 0, 1.0, out)); }
    const mk = (x, y, label, col, a) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(60,40,20,0.3)'; g.fillRect(x - 96, y - 30, 200, 72); g.fillStyle = col; g.fillRect(x - 100, y - 36, 200, 72);
      g.fillStyle = P.ink; g.font = '600 38px Inter Variable'; g.textAlign = 'center'; g.fillText(label, x, y + 12); g.textAlign = 'left'; g.restore(); };
    ['1951–52', '1957', '1962', '1967'].forEach((y, i) => { const a = ramp(time, (K.joint || 0) + i * 0.5, 0.4, out); mk(LS - apart, Y0 + i * DY, y, '#E8D9B5', a); mk(SA + apart, Y0 + i * DY, y, '#E8D9B5', a); });
    if (K.peel) [0, 1, 2].forEach((i) => { const k = ramp(time, K.peel + i * 0.4, 1.2); if (k > 0) mk(SA + apart + k * (40 + i * 30), Y0 + 4 * DY + i * 40 + k * 20, '', '#C99F86', clamp(k * 2)); });
    if (K.snap && time > K.snap) { g.fillStyle = '#D8CBAE'; g.fillRect(LS - apart - 16, Y0 + 4 * DY + 40, 34, 30 * ramp(time, K.snap, 0.3)); mk(LS - apart, Y0 + 4 * DY, '1970', '#E5A08C', ramp(time, K.snap, 0.3)); }
    if (K.y71) mk(LS - apart, Y0 + 4 * DY + 80, '1971', '#E8D9B5', ramp(time, K.y71, 0.4, out));
  }
  B['reel-r3'] = {
    s01_hook(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('INDIA HAS DONE THIS BEFORE', TITLE(300, INKT), 0.3);
      run(tl, t, END, (time) => { vTimeline(g, time, { joint: -2 }); finish(g, time, 0.3); tx.update(time); }); },
    s02_history(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      const K = { joint: T(2) - 4, peel: T(3), snap: T(3) + 2.5, y71: T(4), apart: T(4) + 1 };
      tx.add('1951–1967: MOSTLY TOGETHER', TITLE(352, INKT), T(2), T(3) - 0.2);
      tx.add('1968–69: SOME ASSEMBLIES DISSOLVED EARLY', TITLE(352, { ...INKT, color: '#8A3B2A', font: '700 64px var(--font-display)' }), T(3), K.snap - 0.2);
      tx.add('1970: LOK SABHA DISSOLVED EARLY', TITLE(352, { ...INKT, color: '#8A3B2A', font: '700 64px var(--font-display)' }), K.snap, T(4) - 0.2);
      tx.add('1971: FRESH NATIONAL ELECTION', TITLE(352, INKT), T(4));
      tx.add('Source: PRS; HLC 2024', SRC(288, { ...INKT, color: '#3D4A57' }), T(2));
      run(tl, t, END, (time) => { vTimeline(g, time, K); finish(g, time, 0.3); tx.update(time); }); },
    s03_now(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('CONSTITUTION (129TH AMENDMENT) BILL', TITLE(830, { ...INKT, font: '700 64px var(--font-display)' }), 0.9);
      tx.add('Source: PRS', SRC(990), 0.9);
      run(tl, t, END, (time) => { parliament(g, time); const k = ramp(time, 0.5, 0.8, out); card(g, 110, lerp(2000, 770, k), 860, 290, '#F4ECDB'); finish(g, time, 0.4); tx.update(time); }); },
    s04_payoff(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('THEN vs NOW', TITLE(300), T(6), T(7) - 0.2);
      tx.add('FULL DOCUMENTARY ON YOUTUBE', TITLE(300), T(7));
      tx.add('THEN: TOGETHER', BODY(420, { color: P.ochre }), T(6) + 0.3, T(7) - 0.2);
      tx.add('NOW: AT DIFFERENT TIMES', BODY(500, { color: '#E5826B' }), T(6) + 1.3, T(7) - 0.2);
      run(tl, t, END, (time) => { nightBg(g); const X = mapXf(540, 1000, 0.72, 0.9, -0.08); drawIndia(g, X, { lift: 8 });
        cardsToOne(g, X, 1 - ramp(time, T(6) + 1.3, 1.6), time); finish(g, time); tx.update(time); }); },
  };

  // ---- Short 1: what it is ----
  B.short = {
    s01_today(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('ONE NATION, ONE ELECTION', TITLE(300), 0.3);
      run(tl, t, END, (time) => { nightBg(g); const X = mapXf(540, 1040, 0.82, 0.9, -0.08); drawIndia(g, X, { lift: 8 }); cardsToOne(g, X, 0, time, ramp(time, 0.2, 3.5, (x) => x)); finish(g, time); tx.update(time); }); },
    s02_proposal(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('ONE SHARED CYCLE', TITLE(300), T(3), T(4) - 0.2);
      tx.add('SEPARATE VOTES', TITLE(300, INKT), T(4), T(5) - 0.2);
      tx.add('TIMING, NOT MERGING', TITLE(300, INKT), T(5));
      run(tl, t, END, (time) => {
        if (time < T(4)) { nightBg(g); const X = mapXf(540, 1040, 0.82, 0.9, -0.08); drawIndia(g, X, { lift: 8 }); cardsToOne(g, X, ramp(time, T(3) + 0.2, 2.2), time); finish(g, time); }
        else { street(g, time, { m1: ramp(time, T(4) + 0.4, 0.6, out), m2: ramp(time, T(4) + 1.3, 0.6, out), arm: ramp(time, T(4), 0.4) }); finish(g, time, 0.3); }
        tx.update(time); }); },
    s03_status(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('INTRODUCED DEC 2024', TITLE(300, INKT), 0.4);
      tx.add('129TH AMENDMENT BILL', BODY(530, { ...INKT, font: '800 56px var(--font-text)' }), 0.5, 1.3);
      tx.add('WITH A JOINT PARLIAMENTARY COMMITTEE', BODY(620, { ...INKT, color: '#5A4210', font: '800 58px var(--font-text)' }), 1.4);
      tx.add('Source: PRS Legislative Research', SRC(920, { ...INKT, color: '#3D4A57' }), 0.6);
      run(tl, t, END, (time) => { paperBg(g); const k = ramp(time, 0.2, 0.7, out);   // the ochre TIMING folder (approved Scene 4)
        g.save(); g.translate(0, 40 + (1 - k) * 300); g.globalAlpha = k; g.fillStyle = 'rgba(60,40,20,0.3)'; g.fillRect(200, 470, 700, 380);
        g.fillStyle = '#E7CB86'; g.fillRect(180, 430, 260, 60); g.fillRect(180, 460, 720, 380); g.fillStyle = '#F2D9A0'; g.fillRect(180, 490, 720, 350);
        g.restore();
        stamp(g, 540, 718, 820, '#7E611A', ramp(time, 1.4, 0.4), -0.03, 240); finish(g, time, 0.3); tx.update(time); }); },
    s04_question(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('CAN STATES KEEP THEIR INDEPENDENCE?', TITLE(300), 0.3, T(8) - 0.2);
      tx.add('WHAT DO YOU THINK?', TITLE(300, { color: P.ochre }), T(8));
      run(tl, t, END, (time) => { nightBg(g); const X = mapXf(540, 1040, 0.82, 0.9, -0.08); drawIndia(g, X, { lift: 8 }); stateLights(g, X, 0.85); finish(g, time); tx.update(time); }); },
  };

  // ---- Short 2: two choices ----
  B['short-s2'] = {
    s01_choices(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('LOK SABHA', BODY(300, { ...INKT, font: '800 64px var(--font-text)', color: '#8A6A12' }), 0.6); tx.add('STATE ASSEMBLY', BODY(390, { ...INKT, font: '800 64px var(--font-text)', color: '#2F5F92' }), 1.4);
      run(tl, t, END, (time) => { street(g, time, { m1: ramp(time, 0.6, 0.6, out), m2: ramp(time, 1.4, 0.6, out), arm: ramp(time, 0.3, 0.4) }); finish(g, time, 0.3); tx.update(time); }); },
    s02_together(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('SAME DAY?', TITLE(560, INKT), T(3), T(4));
      tx.add('NATIONAL CAMPAIGNS WEIGH MORE?', TITLE(300, INKT), T(4));
      run(tl, t, END, (time) => { street(g, time, { m1: 1, m2: 1, banners: T(4) }); finish(g, time, 0.3); tx.update(time); }); },
    s03_research(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t); const a = T(5);
      const num = tx.add('0% HIGHER PROBABILITY', TITLE(330, { font: '700 104px var(--font-display)' }), a + 0.8);
      tx.add('of the same party winning across national and state tiers', BODY(570, { font: '500 56px var(--font-text)', color: '#DCE8F6' }), a + 1.4);
      tx.add('A RESEARCH FINDING, NOT A FORECAST', BODY(740, { font: '800 58px var(--font-text)', color: '#F4D7A0' }), a + 2.2);
      tx.add('Source: J. Comparative Economics, 2025', SRC(915), a + 0.6);
      run(tl, t, END, (time) => { countUp(num, time, a + 0.8, 1.6, 21, '% HIGHER PROBABILITY'); const z = 1 + Math.max(0, time - a) * 0.004; g.setTransform(z, 0, 0, z, 540 * (1 - z), 700 * (1 - z)); studyCard(g, time, a - 0.4); g.setTransform(1, 0, 0, 1, 0, 0); finish(g, time); tx.update(time); }); },
    s04_question(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('WILL STATE ISSUES BE HEARD?', TITLE(300), 0.3, T(8) - 0.2);
      tx.add('WHAT DO YOU THINK?', TITLE(300, { color: P.ochre }), T(8));
      run(tl, t, END, (time) => { nightBg(g); const X = mapXf(540, 1040, 0.82, 0.9, -0.08); drawIndia(g, X, { lift: 8 }); stateLights(g, X, 0.9 - ramp(time, 0.5, 2) * 0.35); finish(g, time); tx.update(time); }); },
  };

  // ---- Short 3: dictatorship? ----
  B['short-s3'] = {
    s01_question(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('DICTATORSHIP?', TITLE(300), 0.3); tx.add('NOT AUTOMATICALLY', TITLE(410, { color: P.ochre }), T(2));
      run(tl, t, END, (time) => { parliament(g, time); finish(g, time, 0.45); tx.update(time); }); },
    s02_examples(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t); const SE = place('Sweden'), ZA = place('South Africa'), mid = (t.end - t.start) / 2;
      tx.add('SWEDEN: SAME DAY, 3 BALLOTS', BODY(300, { font: '700 60px var(--font-text)' }), 0.3, mid);
      tx.add('SOUTH AFRICA: NATIONAL + PROVINCIAL TOGETHER', BODY(300, { font: '700 60px var(--font-text)' }), mid + 0.2);
      tx.add('Source: Swedish Election Authority; SAnews', SRC(925), 0.4);
      run(tl, t, END, (time) => { nightBg(g);
        if (time < mid) { [['#E0B64A', 0], ['#2E5C76', 1], ['#3E6E8E', 2]].forEach(([c, i]) => drawPlace(g, SE, 330, 720, 170, c, i * 50 * ramp(time, 0.4 + i * 0.3, 0.7, out)));
          [['#F2D24B', 0], ['#5B8FC9', 0.25], ['#F5F0E6', 0.5]].forEach(([c, d], i) => ballotPaper(g, 640 + i * 125, 780, c, ramp(time, 1.2 + d, 0.6, back), (i - 1) * 0.08)); }
        else { [['#C8902E', 0], ['#3E6E8E', 1]].forEach(([c, i]) => drawPlace(g, ZA, 360, 760, 380, c, i * 50 * ramp(time, mid + 0.3 + i * 0.3, 0.7, out)));
          [['#5B8FC9', 0], ['#E8955A', 0.25], ['#E7A3B8', 0.5]].forEach(([c, d], i) => ballotPaper(g, 680 + i * 120, 800, c, ramp(time, mid + 1 + d, 0.6, back), (i - 1) * 0.08)); }
        finish(g, time); tx.update(time); }); },
    s03_questions(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('REAL QUESTIONS', TITLE(320), 0.3, T(5) - 0.2);
      tx.add('NATIONAL CAMPAIGNS DOMINATE?', BODY(320, { color: '#F0A28E' }), T(5), T(7) - 0.2);
      tx.add('STATE SPACE?', BODY(480, { color: '#F0A28E' }), T(6), T(7) - 0.2);
      tx.add('NO TIME LIMIT ON DELAYING A STATE ELECTION', TITLE(330, { font: '700 66px var(--font-display)' }), T(7));
      tx.add('Source: PRS Legislative Research', SRC(915), T(7));
      run(tl, t, END, (time) => { nightBg(g);
        if (time >= T(7)) { card(g, 100, 290, 880, 560, '#9C4535', ramp(time, T(7), 0.5, out));
          const a = ramp(time, T(7) + 0.6, 0.6); if (a > 0) { const len = 200 + (time - T(7)) * 40; g.strokeStyle = rgba(P.ochre, a); g.lineWidth = 8; g.setLineDash([22, 14]); g.beginPath(); g.moveTo(170, 760); g.lineTo(170 + len, 760); g.stroke(); g.setLineDash([]); g.fillStyle = rgba(P.ochre, a); g.fillRect(140, 730, 60, 60); } }
        else { const X = mapXf(540, 1000, 0.6, 0.9, -0.08); drawIndia(g, X, { lift: 8 }); stateLights(g, X, 0.85 - ramp(time, T(5), 3) * 0.3); }
        finish(g, time); tx.update(time); }); },
    s04_safeguards(tl, ctx, layer, t) { const { T, END, g, tx } = setup(layer, t);
      tx.add('COMPETITION · STATES · INSTITUTIONS', TITLE(300, { font: '700 64px var(--font-display)' }), T(9), T(11) - 0.2);
      tx.add('WHAT DO YOU THINK?', TITLE(300, { color: P.ochre }), T(11));
      run(tl, t, END, (time) => { pillars(g, time, 0.1, [T(9), T(9) + (T(10) - T(9)) / 2, T(10)]); finish(g, time); tx.update(time); }); },
  };

  must(B[FMT], 'no portrait scenes for format ' + FMT);
  Object.assign(SW.SCENES, B[FMT]);
})();
