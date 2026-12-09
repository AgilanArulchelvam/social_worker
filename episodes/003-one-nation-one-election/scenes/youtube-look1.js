// Episode 003, look stills for scenes s01-s04 (YouTube, script v1). Scores: storyboard/scores/youtube/.
// Canvas 2D in the channel palette (VISUAL_STANDARD "Production standard"). India from
// visuals/data/india.js (Natural Earth), borders as administered, disputed areas hatched and dashed,
// no convention sentence on screen (D7). Counts and lists are asserted in code against the research claims.
(function () {
  const SW = window.SW;
  const P = { mid: '#101E27', mid2: '#17303D', paper: '#E8DFCC', terra: '#C85C43', ochre: '#D1A957', ochreDk: '#7E611A',
    green: '#5E9C6B', amber: '#E0A43A', blue: '#5B8FC9', cream: '#FFF6E4' };
  const W = 1920, H = 1080;
  const must = (ok, msg) => { if (!ok) throw new Error('episode 003 look: ' + msg); };

  // ---- research facts used on screen (claims C6, C7) ----------------------------------------------------
  const RATIFIED = ['Assam', 'Bihar', 'Andhra Pradesh', 'Madhya Pradesh', 'Manipur', 'Meghalaya', 'Arunachal Pradesh'];   // C7
  const NEEDED = 14, STATES_TOTAL = 28;                                                                        // C6
  must(RATIFIED.length === 7, 'C7 lists seven states');

  // ---- maths ------------------------------------------------------------------------------------------------
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const io = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const out = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const back = (x) => { x = clamp(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const ramp = (t, a, d, e = io) => e((t - a) / d);
  const lerp = (a, b, k) => a + (b - a) * k;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgba = (h, a) => `rgba(${hex(h).join(',')},${a.toFixed(3)})`;
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };

  // ---- shared: grain, vignette, text boxes, India --------------------------------------------------------
  let GRAIN = null;
  function grain() {
    if (GRAIN) return GRAIN;
    GRAIN = document.createElement('canvas'); GRAIN.width = W + 128; GRAIN.height = H + 128;
    const gg = GRAIN.getContext('2d'), im = gg.createImageData(GRAIN.width, GRAIN.height), q = SW.rng(SW.seed('grain-003'));
    for (let i = 0; i < im.data.length; i += 4) { const v = (q() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    gg.putImageData(im, 0, 0); return GRAIN;
  }
  function finish(g, time, vig = 0.42, gr = 0.06) {
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.1);
    vg.addColorStop(0, 'rgba(16,30,39,0)'); vg.addColorStop(1, `rgba(16,30,39,${vig})`);
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.globalAlpha = gr; g.drawImage(grain(), -((time * 97) % 128), -((time * 61) % 128)); g.globalAlpha = 1;
  }
  function canvasIn(layer) {
    const c = SW.html('canvas', { width: W, height: H }, layer);
    Object.assign(c.style, { position: 'absolute', left: 0, top: 0 });
    return c.getContext('2d');
  }
  // a text element the render check can see; shown between a and b (scene seconds) with a short fade
  function texts(layer) {
    const list = [];
    const add = (html, css, a, b = 1e9, rise = 18) => {
      const e = SW.html('div', { 'data-text': '' }, layer);
      Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', opacity: 0, font: '500 44px var(--font-text)', color: P.paper }, css);
      e.innerHTML = html; list.push({ e, a, b, rise }); return e;
    };
    const update = (time) => { for (const x of list) {
      const o = ramp(time, x.a, 0.45, out) * (1 - ramp(time, x.b, 0.4));
      x.e.style.opacity = o.toFixed(3); x.e.style.transform = `translateY(${((1 - ramp(time, x.a, 0.6, out)) * x.rise).toFixed(1)}px)`; } };
    return { add, update };
  }
  const SRC = (css) => Object.assign({ left: '96px', bottom: '54px', font: '500 44px var(--font-text)', color: 'rgba(232,223,204,0.86)', textShadow: '0 2px 12px rgba(16,30,39,0.8)' }, css || {});

  let INDIA = null;
  function india() {
    if (INDIA) return INDIA;
    const D = SW.data.india;
    INDIA = { D, states: Object.fromEntries(Object.entries(D.states).map(([n, s]) => [n, { p: new Path2D(s.d), c: s.c }])),
      neighbours: Object.values(D.neighbours).map((d) => new Path2D(d)), disputed: D.disputed.map((a) => new Path2D(a.d)) };
    INDIA.all = new Path2D(); for (const s of Object.values(INDIA.states)) INDIA.all.addPath(s.p);
    for (const n of RATIFIED) must(INDIA.states[n], 'no state ' + n);
    const hc = document.createElement('canvas'); hc.width = hc.height = 12; const hg = hc.getContext('2d');
    hg.strokeStyle = 'rgba(232,223,204,0.55)'; hg.lineWidth = 1.4; hg.beginPath(); hg.moveTo(0, 12); hg.lineTo(12, 0); hg.stroke();
    INDIA.hatch = hc;
    return INDIA;
  }
  // map space (box 1000 x 1078.5) -> screen: centre (cx, cy), scale s, tilt (vertical squash), skew
  function mapXf(cx, cy, s, tilt = 1, skew = 0) {
    const [bw, bh] = SW.data.india.box;
    const a = s, d = s * tilt, c = skew * s, e = cx - (bw / 2) * a - (bh / 2) * c, f = cy - (bh / 2) * d;
    return { m: [a, 0, c, d, e, f], pt: (x, y) => [a * x + c * y + e, d * y + f], s };
  }
  function drawIndia(g, X, o) {
    const I = india(), { fill, stroke = 'rgba(232,223,204,0.55)', hair = 1.3, neighbours = true, base = P.mid2, lift = 0 } = o;
    g.save(); g.setTransform(...X.m);
    if (neighbours) { g.fillStyle = 'rgba(232,223,204,0.07)'; g.strokeStyle = 'rgba(232,223,204,0.16)'; g.lineWidth = hair / X.s;
      for (const p of I.neighbours) { g.fill(p); g.stroke(p); } }
    if (lift) { g.save(); g.translate(0, lift / X.s); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fill(I.all); g.restore(); }
    for (const [n, s] of Object.entries(I.states)) { g.fillStyle = fill ? fill(n) : base; g.fill(s.p); }
    g.strokeStyle = stroke; g.lineWidth = hair / X.s; g.lineJoin = 'round';
    for (const s of Object.values(I.states)) g.stroke(s.p);
    g.fillStyle = g.createPattern(I.hatch, 'repeat'); g.globalAlpha = 0.6;
    for (const p of I.disputed) g.fill(p);
    g.globalAlpha = 1; g.setLineDash([6 / X.s, 5 / X.s]); g.strokeStyle = 'rgba(232,223,204,0.7)';
    for (const p of I.disputed) g.stroke(p);
    g.restore();
  }
  function dust(g, time, seed, n, area, col) {   // light motes drifting in a beam
    const q = SW.rng(SW.seed(seed));
    for (let i = 0; i < n; i++) {
      const x0 = q() * area[2], y0 = q() * area[3], sp = 6 + q() * 10, ph = q() * 6.28, r = 0.8 + q() * 2.2;
      const x = area[0] + ((x0 + time * sp) % area[2]), y = area[1] + y0 + Math.sin(time * 0.6 + ph) * 14;
      g.fillStyle = rgba(col, 0.25 + 0.35 * Math.abs(Math.sin(time * 0.8 + ph))); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }
  // illustrative constituency lines: a jittered grid clipped to India, each segment drawn at its own time
  let MESH = null;
  function mesh() {
    if (MESH) return MESH;
    const q = SW.rng(SW.seed('mesh-003')), [bw, bh] = SW.data.india.box, cs = 30, pts = {};
    for (let j = 0; j * cs <= bh + cs; j++) for (let i = 0; i * cs <= bw + cs; i++) pts[i + ',' + j] = [i * cs + (j % 2) * cs / 2 + (q() - 0.5) * cs * 0.7, j * cs + (q() - 0.5) * cs * 0.7];
    MESH = [];
    for (let j = 0; j * cs <= bh; j++) for (let i = 0; i * cs <= bw; i++) {
      const a = pts[i + ',' + j];
      for (const k of [(i + 1) + ',' + j, i + ',' + (j + 1)]) if (pts[k]) MESH.push([a, pts[k], q()]);
    }
    return MESH;
  }
  function drawMesh(g, X, k, col) {
    const I = india(); g.save(); g.setTransform(...X.m); g.clip(I.all);
    g.strokeStyle = col; g.lineWidth = 1.1 / X.s;
    g.beginPath();
    for (const [a, b, r] of mesh()) { if (r > k) continue; g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
    g.stroke(); g.restore();
  }

  // ======================================================================================================
  // s01_ballot (p1-p4): macro ballot under a lamp -> pull back to India at night -> title
  SW.SCENES.s01_ballot = function (tl, ctx, layer, t) {
    const T = (n) => t.p(n) - t.start, END = t.end - t.start + 1.2;
    const g = canvasIn(layer), tx = texts(layer);
    const K = { pull: T(2), leaves: T(3), title: T(4) };
    const title = tx.add('ONE NATION, ONE ELECTION', { left: '50%', top: '760px', marginLeft: '-640px', width: '1280px', textAlign: 'center', font: '600 96px var(--font-display)', color: P.cream, letterSpacing: '0.04em', textShadow: '0 4px 30px rgba(16,30,39,0.9)' }, K.title);
    function ballot(x, y, s, a) {   // a blank generic ballot: rows with an empty circle each; no parties
      g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-300 + 14, -420 + 20, 600, 840);
      const pg = g.createLinearGradient(-300, -420, 300, 420); pg.addColorStop(0, '#FBF4E4'); pg.addColorStop(1, '#E4D7BC');
      g.fillStyle = pg; g.fillRect(-300, -420, 600, 840);
      g.strokeStyle = 'rgba(40,40,40,0.55)'; g.lineWidth = 2;
      g.fillStyle = 'rgba(40,40,40,0.18)'; g.fillRect(-260, -380, 520, 60);
      for (let i = 0; i < 8; i++) { const yy = -290 + i * 84; g.strokeRect(-260, yy, 520, 72);
        g.fillStyle = 'rgba(40,40,40,0.14)'; g.fillRect(-240, yy + 26, 260, 10); g.fillRect(-240, yy + 44, 170, 8);
        g.beginPath(); g.arc(200, yy + 36, 22, 0, 7); g.stroke(); }
      g.restore();
    }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      const pull = ramp(time, K.pull, 4.2);               // 0 = macro, 1 = aerial map
      g.fillStyle = P.mid; g.fillRect(0, 0, W, H);
      // the map (behind the ballot), drifting east after the pull
      const drift = Math.max(0, time - K.pull) * 4;
      const X = mapXf(W / 2 + 120 - drift, H / 2 + 30, lerp(1.8, 0.86, pull), 0.86, -0.12);
      if (pull > 0) {
        g.globalAlpha = clamp(pull * 1.6); drawIndia(g, X, { base: P.mid2, lift: 10 }); g.globalAlpha = 1;
        const mk = ramp(time, K.pull + 0.8, 5.5, (x) => x);
        drawMesh(g, X, mk, rgba(P.ochre, 0.55));
        // a glow on the newest lines
        g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'blur(6px)'; drawMesh(g, X, mk, rgba(P.ochre, 0.25)); g.restore();
        // faint calendar leaves behind (p3)
        const la = ramp(time, K.leaves, 1.6) * 0.16;   // calendar leaves, far behind: small, soft, at the edges
        if (la > 0) { g.save(); g.filter = 'blur(3px)';
          for (const [lx, ly, r] of [[170, 210, -0.12], [330, 520, 0.08], [1580, 180, 0.1], [1700, 470, -0.06], [1500, 760, 0.04]]) {
            g.save(); g.translate(lx, ly + Math.sin(time * 0.5 + lx) * 6); g.rotate(r);
            g.fillStyle = rgba(P.paper, la); g.fillRect(-36, -42, 72, 84); g.fillStyle = rgba(P.terra, la * 1.2); g.fillRect(-36, -42, 72, 16); g.restore(); }
          g.restore(); }
      }
      // the ballot under the lamp, pulled away
      const ba = 1 - ramp(time, K.pull + 1.2, 2.2);
      if (ba > 0) {
        const s = lerp(1.32 + time * 0.006, 0.18, pull);
        ballot(W / 2 + 40 + time * 3, H / 2 + lerp(60, 0, pull), s, ba);
        const lamp = g.createRadialGradient(420, 160, 40, 420, 160, 1300); lamp.addColorStop(0, `rgba(255,214,150,${0.32 * ba})`); lamp.addColorStop(1, 'rgba(255,214,150,0)');
        g.fillStyle = lamp; g.fillRect(0, 0, W, H);
        dust(g, time, 'lamp', 60, [100, 0, 1200, 900], '#FFE6B8');
      }
      // title light: a low band under the words
      const ta = ramp(time, K.title, 0.6, out);
      if (ta > 0) { const bg = g.createLinearGradient(0, 640, 0, 960); bg.addColorStop(0, 'rgba(16,30,39,0)'); bg.addColorStop(0.5, `rgba(16,30,39,${0.75 * ta})`); bg.addColorStop(1, 'rgba(16,30,39,0)'); g.fillStyle = bg; g.fillRect(0, 640, W, 320); }
      finish(g, time);
      tx.update(time);
      const k = back(ramp(time, K.title, 0.7, (x) => x));   // the title lands with a small overshoot
      title.style.transform = `scale(${lerp(1.12, 1, k).toFixed(3)})`;
    }
    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };

  // ======================================================================================================
  // s02_calendar (p5-p12): date leaves over the states slide together, freeze before merging;
  // national layer brightens; cut to a generic parliament building with a fast push
  SW.SCENES.s02_calendar = function (tl, ctx, layer, t) {
    const T = (n) => t.p(n) - t.start, END = t.end - t.start + 1.2;
    const g = canvasIn(layer), tx = texts(layer);
    const K = { pop: T(5), slide: T(6), freeze: T(7), q1: T(9), q2: T(10), cut: T(12) };
    const LEAF_STATES = ['Rajasthan', 'Uttar Pradesh', 'Maharashtra', 'Tamil Nadu', 'West Bengal', 'Gujarat', 'Karnataka', 'Bihar', 'Odisha', 'Kerala', 'Punjab', 'Assam', 'Telangana', 'Jharkhand'];
    const TARGET = 'Madhya Pradesh';
    const ISLANDS = new Set(['Lakshadweep', 'Andaman and Nicobar', 'Puducherry', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Goa', 'Delhi']);
    tx.add('DELIMITATION &nbsp;→&nbsp; REPRESENTATION &nbsp;→&nbsp; <span style="color:#D1A957">ELECTION TIMING</span>', { left: '96px', top: '72px', font: '600 52px var(--font-display)', color: P.cream, textShadow: '0 2px 16px rgba(16,30,39,0.9)' }, T(8), K.cut - 0.3);

    function leaf(x, y, sc, a, i) {   // a small calendar page standing up; one illustrative day circled
      g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(sc, sc);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(6, 4, 48, 10, 0, 0, 7); g.fill();     // contact shadow on the map
      g.translate(0, -118);
      g.fillStyle = '#F4ECDB'; g.fillRect(-46, 0, 92, 112);
      g.fillStyle = P.terra; g.fillRect(-46, 0, 92, 24);
      g.fillStyle = 'rgba(30,30,30,0.35)';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) g.fillRect(-36 + c * 16, 36 + r * 18, 9, 9);
      const q = SW.rng(SW.seed('leaf' + i)), cr = (q() * 4) | 0, cc = (q() * 5) | 0;
      g.strokeStyle = P.terra; g.lineWidth = 3; g.beginPath(); g.arc(-36 + cc * 16 + 4.5, 36 + cr * 18 + 4.5, 9, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(30,30,30,0.4)'; g.lineWidth = 1.5; g.strokeRect(-46, 0, 92, 112);
      g.restore();
    }
    function parliament(time) {   // a generic domed civic building at dusk; not a likeness
      const k = ramp(time, K.cut, 2.4, out), s = lerp(0.82, 1.18, k) + (time - K.cut) * 0.004;
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1B3346'); sky.addColorStop(0.6, '#6E5A62'); sky.addColorStop(1, '#D59A6A');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // the ground: a forecourt with lines running to the building, lamp posts either side
      const gy = H * 0.78 + 80 * s;
      const gd = g.createLinearGradient(0, gy, 0, H); gd.addColorStop(0, '#3A3138'); gd.addColorStop(1, '#1C1A20');
      g.fillStyle = gd; g.fillRect(0, gy, W, H - gy);
      g.strokeStyle = 'rgba(255,200,140,0.12)'; g.lineWidth = 2;
      for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(W / 2 + i * 60 * s, gy); g.lineTo(W / 2 + i * 420, H); g.stroke(); }
      for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
        const px = W / 2 + side * (520 + j * 260) * s * (1 + j * 0.35), py = gy + 30 + j * 70, hgt = 150 + j * 70;
        g.fillStyle = '#121016'; g.fillRect(px - 4, py - hgt, 8, hgt);
        const lg = g.createRadialGradient(px, py - hgt, 2, px, py - hgt, 60 + j * 20); lg.addColorStop(0, 'rgba(255,214,150,0.9)'); lg.addColorStop(1, 'rgba(255,214,150,0)');
        g.fillStyle = lg; g.fillRect(px - 90, py - hgt - 90, 180, 180);
      }
      g.save(); g.translate(W / 2, H * 0.78); g.scale(s, s);
      g.fillStyle = '#2A2A33';
      g.fillRect(-760, -40, 1520, 120);                                // plinth
      g.fillStyle = '#3A3640'; g.fillRect(-700, -230, 1400, 190);       // colonnade block
      g.fillStyle = '#4C4650'; for (let i = 0; i < 36; i++) g.fillRect(-680 + i * 38.5, -215, 14, 170);
      g.fillStyle = '#2E2B35'; g.fillRect(-720, -250, 1440, 24);
      g.beginPath(); g.ellipse(0, -250, 220, 150, 0, Math.PI, 2 * Math.PI); g.fillStyle = '#3C3742'; g.fill();   // low dome
      g.fillStyle = '#2E2B35'; g.fillRect(-6, -420, 12, 26);
      // warm windows
      g.fillStyle = 'rgba(255,205,130,0.75)'; for (let i = 0; i < 18; i++) g.fillRect(-660 + i * 77, -120, 16, 40);
      g.restore();
      const rim = g.createLinearGradient(0, H * 0.4, 0, H); rim.addColorStop(0, 'rgba(255,170,110,0)'); rim.addColorStop(1, 'rgba(255,170,110,0.18)'); g.fillStyle = rim; g.fillRect(0, 0, W, H);
    }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (time >= K.cut) { parliament(time); finish(g, time, 0.5); tx.update(time); return; }
      g.fillStyle = P.mid; g.fillRect(0, 0, W, H);
      const push = ramp(time, K.q1, 6, (x) => x) * 0.04;
      const X = mapXf(W / 2 + 20, H / 2 + 40, 1.12 * (1 + push), 0.8, -0.14 + time * 0.0015);
      const nat = ramp(time, K.q1, 1.2), dim = ramp(time, K.q2, 1.2);
      const DIMMED = new Set(['Tamil Nadu', 'Kerala', 'West Bengal', 'Punjab', 'Odisha', 'Assam']);
      drawIndia(g, X, { lift: 10, fill: (n) => mix(P.mid2, '#2C5568', nat * 0.6 * (DIMMED.has(n) ? 1 - dim * 0.7 : 1)) });
      drawMesh(g, X, 1, rgba(P.ochre, 0.18));
      // state lights: small warm points; some dip (never out)
      const I = india();
      for (const n of Object.keys(I.states)) { if (ISLANDS.has(n)) continue; const [x, y] = X.pt(...I.states[n].c); const a = DIMMED.has(n) ? 0.85 - dim * 0.45 : 0.85;
        const gl = g.createRadialGradient(x, y, 0, x, y, 26); gl.addColorStop(0, rgba('#FFD58A', a)); gl.addColorStop(1, 'rgba(255,213,138,0)'); g.fillStyle = gl; g.fillRect(x - 26, y - 26, 52, 52); }
      if (nat > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const [cx, cy] = X.pt(500, 520); const gl = g.createRadialGradient(cx, cy, 30, cx, cy, 560);
        gl.addColorStop(0, `rgba(91,143,201,${0.22 * nat})`); gl.addColorStop(1, 'rgba(91,143,201,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); g.restore(); }
      // leaves: pop up (p5), slide towards one date (p6), freeze a breath before merging (p7)
      const [tx0, ty0] = X.pt(...I.states[TARGET].c);
      const order = LEAF_STATES.map((n, i) => {
        const [sx, sy] = X.pt(...I.states[n].c), ang = Math.atan2(sy - ty0, sx - tx0);
        const k = ramp(time, K.slide + i * 0.12, K.freeze - K.slide - 0.3, io);
        const ex = tx0 + Math.cos(ang) * 190, ey = ty0 + Math.sin(ang) * 115;   // stop on a ring round the shared date
        return { x: lerp(sx, ex, k), y: lerp(sy, ey, k), a: ramp(time, K.pop + i * 0.14, 0.4, out), i };
      }).sort((a, b) => a.y - b.y);
      // the shared date the leaves are heading for: a soft ochre ring on the map
      const ring = ramp(time, K.slide, 1.2);
      if (ring > 0) { g.strokeStyle = rgba(P.ochre, 0.6 * ring); g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.ellipse(tx0, ty0, 165, 100, 0, 0, 7); g.stroke(); g.setLineDash([]); }
      for (const L of order) leaf(L.x, L.y, 0.34 + 0.06 * back(clamp(L.a)), clamp(L.a), L.i);
      finish(g, time);
      tx.update(time);
    }
    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };

  // ======================================================================================================
  // s03_bills (p13-p20): three bills slide onto a paper desk; PASSED stamp; the four changes as objects
  SW.SCENES.s03_bills = function (tl, ctx, layer, t) {
    const T = (n) => t.p(n) - t.start, END = t.end - t.start + 1.2;
    // the desk and what is written on its papers move together (the camera push); labels stay put
    const stage = SW.html('div', {}, layer); Object.assign(stage.style, { position: 'absolute', inset: 0, transformOrigin: '45% 45%' });
    const g = canvasIn(stage), tx = texts(layer), on = texts(stage);
    const K = { bills: T(14), map0: T(15), stamp: T(16), seats: T(17), freeze: T(18), redraw: T(19), women: T(20) };
    const SEATS_BEFORE = 10, SEATS_AFTER = 15;   // an illustration of "+50%" (C3)
    must(SEATS_AFTER === SEATS_BEFORE * 1.5, '+50% seats');
    const BILLS = [['Constitution', '(132nd Amendment) Bill'], ['Delimitation', '(Second) Bill'], ['UT Laws (Amendment)', 'Second Bill']];
    const DOC = [[110, 250, 0], [480, 270, 0], [850, 250, 0]], DW = 340, DH = 600;
    const ink = '#1E2A33';
    BILLS.forEach(([a, b], i) => on.add(`<div style="font:600 46px var(--font-display);color:${ink}">${a}</div><div style="font:500 44px var(--font-text);color:#3D4A57">${b}</div>`,
      { left: DOC[i][0] + 26 + 'px', top: DOC[i][1] + 40 + 'px', whiteSpace: 'normal', width: DW - 50 + 'px', lineHeight: '1.15' }, K.bills + i * 0.9 + 0.4, 1e9, 10));
    tx.add('30 NOV 2026', { left: '150px', top: '120px', font: '700 52px var(--font-data)', color: P.terra, letterSpacing: '0.08em' }, K.bills + 2.8);
    const stampEl = on.add('PASSED BY PARLIAMENT', { left: '260px', top: '560px', font: '800 64px var(--font-text)', color: '#3E7F52', border: '7px solid #3E7F52', padding: '10px 26px', borderRadius: '10px', letterSpacing: '0.05em', transformOrigin: '50% 50%' }, K.stamp, 1e9, 0);
    const LBL = { right: '96px', top: '96px', textAlign: 'right', font: '700 60px var(--font-display)', color: ink };
    tx.add('+50% SEATS', LBL, K.seats, K.freeze - 0.2);
    tx.add('STATE SHARES FROZEN UNTIL 2051', Object.assign({}, LBL, { font: '700 52px var(--font-display)' }), K.freeze, K.redraw - 0.2);
    tx.add('LATEST CENSUS', LBL, K.redraw, K.women - 0.2);
    tx.add("WOMEN'S RESERVATION", LBL, K.women);
    tx.add('Source: PRS Legislative Research; The Thursday Times', SRC({ color: '#3D4A57', textShadow: 'none' }), K.bills + 1);

    function paper(x, y, w, h, rot, sh = 1) {
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
      g.fillStyle = `rgba(60,40,20,${0.22 * sh})`; g.fillRect(-w / 2 + 12, -h / 2 + 18, w, h);
      const pg = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); pg.addColorStop(0, '#FBF6EA'); pg.addColorStop(1, '#ECE2CD');
      g.fillStyle = pg; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = 'rgba(30,42,51,0.12)'; for (let i = 0; i < 8; i++) g.fillRect(-w / 2 + 28, -h / 2 + Math.max(260, h * 0.48) + i * 30, w - 56 - (i % 3) * 40, 8);
      g.restore();
    }
    function seat(x, y, a, s, col) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
      g.fillStyle = 'rgba(60,40,20,0.25)'; g.beginPath(); g.ellipse(4, 26, 22, 6, 0, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.roundRect(-18, -24, 36, 30, 8); g.fill(); g.fillRect(-20, 4, 40, 14); g.restore(); }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      // the desk: paper-toned, window light from the upper right
      const dk = g.createLinearGradient(0, 0, W, H); dk.addColorStop(0, '#CDBF9F'); dk.addColorStop(1, '#B9A985'); g.fillStyle = dk; g.fillRect(0, 0, W, H);
      const win = g.createRadialGradient(W * 0.85, -100, 100, W * 0.85, -100, 1500); win.addColorStop(0, 'rgba(255,247,226,0.5)'); win.addColorStop(1, 'rgba(255,247,226,0)'); g.fillStyle = win; g.fillRect(0, 0, W, H);
      stage.style.transform = `scale(${(1 + Math.min(time, END) * 0.0008).toFixed(4)})`;
      // a small map on its own sheet (constituency lines redraw at p19)
      const ma = ramp(time, K.map0, 1);
      if (ma > 0) { g.save(); g.globalAlpha = ma; paper(1290, 500, 440, 400, 0.02, 0.8);
        const X = mapXf(1510, 700, 0.32, 1, 0); g.save(); g.setTransform(...X.m); g.fillStyle = '#E3D6B8'; g.fill(india().all); g.strokeStyle = 'rgba(30,42,51,0.6)'; g.lineWidth = 1.2 / X.s; g.stroke(india().all); g.restore();
        const rk = ramp(time, K.redraw, 2.4, (x) => x);
        drawMesh(g, X, rk > 0 ? rk : 0.9, rk > 0 ? rgba(P.terra, 0.75) : 'rgba(30,42,51,0.35)');
        g.restore(); }
      // three bills slide in, one by one, side by side
      DOC.forEach(([x, y], i) => { const k = ramp(time, K.bills + i * 0.9, 0.9, out); if (k <= 0) return;
        paper(lerp(x - 900, x, k), y, DW, DH, (i - 1) * 0.012 * k); });
      // seats: 10, then 5 more pop in (+50%)
      const sa = ramp(time, K.map0 + 0.5, 0.8);
      for (let i = 0; i < SEATS_AFTER; i++) { const extra = i >= SEATS_BEFORE, a = extra ? ramp(time, K.seats + 0.4 + (i - SEATS_BEFORE) * 0.18, 0.35, out) : sa;
        if (a > 0) seat(1340 + (i % 5) * 78, 230 + Math.floor(i / 5) * 76, a, extra ? back(a) : 1, extra ? P.ochre : '#4F6A78'); }
      // ribbon round the seats with a 2051 tag (shares frozen)
      const rb = ramp(time, K.freeze, 1.0, out);
      if (rb > 0) { g.strokeStyle = P.terra; g.lineWidth = 8; g.beginPath(); g.rect(1305, 190, 390 * rb, 240); g.stroke();
        g.fillStyle = '#F3E9D2'; g.save(); g.translate(1700, 400); g.rotate(0.12); g.fillRect(-10, 0, 150, 70); g.fillStyle = P.terra; g.font = '700 46px IBM Plex Mono'; g.fillText('2051', 4, 52); g.restore(); }
      // women's reservation ribbon across the three bills
      const wr = ramp(time, K.women, 1.2, out);
      if (wr > 0) { g.save(); g.translate(100, 690); g.rotate(-0.03); g.fillStyle = '#7A4B8C'; g.fillRect(0, 0, 1110 * wr, 34); g.restore(); }
      dust(g, time, 'desk', 40, [900, 0, 1000, 700], '#FFF6DC');
      finish(g, time, 0.3, 0.05);
      tx.update(time); on.update(time);
      const sk = ramp(time, K.stamp, 0.32, (x) => x);   // the stamp: drop from above, slight bounce
      stampEl.style.transform = `rotate(-8deg) scale(${lerp(1.8, 1, back(sk)).toFixed(3)})`;
    }
    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };

  // ======================================================================================================
  // s04_ratify (p21-p28): the counter, seven amber states, "not complete", then two folders
  SW.SCENES.s04_ratify = function (tl, ctx, layer, t) {
    const T = (n) => t.p(n) - t.start, END = t.end - t.start + 1.2;
    const g = canvasIn(layer), tx = texts(layer);
    const K = { counter: T(23), amber: T(24), stop: T(25), folders: T(26), rep: T(27), tim: T(28) };
    const L = { left: '120px', font: '600 48px var(--font-text)', color: P.cream, textShadow: '0 2px 14px rgba(16,30,39,0.9)' };
    tx.add(`${NEEDED} OF ${STATES_TOTAL} STATES MUST AGREE`, Object.assign({ top: '200px' }, L), K.counter, K.stop - 0.2);
    const count = tx.add('0', { left: '120px', top: '290px', font: '700 150px var(--font-display)', color: P.amber, textShadow: '0 4px 24px rgba(16,30,39,0.9)' }, K.counter, K.stop - 0.2, 0);
    tx.add(`/ ${NEEDED} NEEDED`, { left: '230px', top: '360px', font: '600 56px var(--font-text)', color: 'rgba(232,223,204,0.8)' }, K.counter, K.stop - 0.2);
    tx.add('AT LEAST 7 AGREED (9 DEC 2026)', Object.assign({ top: '520px', color: P.amber }, L), K.amber + RATIFIED.length * 0.55 + 0.3, K.stop - 0.2);
    tx.add("PRESIDENT'S ASSENT: PENDING", Object.assign({ top: '600px', color: 'rgba(232,223,204,0.8)' }, L), K.amber + RATIFIED.length * 0.55 + 1.2, K.stop - 0.2);
    tx.add('THE PROCESS IS NOT COMPLETE', { left: '50%', top: '480px', marginLeft: '-700px', width: '1400px', textAlign: 'center', font: '600 84px var(--font-display)', color: P.cream, textShadow: '0 4px 30px rgba(16,30,39,0.95)' }, K.stop + 0.5, K.folders - 0.3);
    tx.add('Source: India TV; ETV Bharat; Greater Kashmir (as of 9 Dec 2026)', SRC(), K.counter + 0.5, K.folders - 0.3);
    const FL = { top: '300px', font: '700 64px var(--font-display)', color: '#1E2A33', textAlign: 'center', width: '640px' };
    tx.add('REPRESENTATION<div style="font:500 44px var(--font-text);color:#3D4A57;margin-top:10px">Delimitation · 132nd Amendment</div>', Object.assign({ left: '230px' }, FL), K.rep);
    tx.add('TIMING<div style="font:500 44px var(--font-text);color:#3D4A57;margin-top:10px">One Nation, One Election · 129th Amendment Bill</div>', Object.assign({ left: '1050px', width: '700px', whiteSpace: 'normal' }, FL), K.tim);
    tx.add('Source: PRS Legislative Research', SRC({ color: '#3D4A57', textShadow: 'none' }), K.folders + 0.5);

    function folder(x, y, a, col) { g.save(); g.globalAlpha = a; g.translate(x, y);
      g.fillStyle = 'rgba(40,30,20,0.3)'; g.fillRect(16, 22, 700, 560);
      g.fillStyle = mix(col, '#000000', 0.12); g.beginPath(); g.moveTo(0, 0); g.lineTo(240, 0); g.lineTo(280, 40); g.lineTo(700, 40); g.lineTo(700, 560); g.lineTo(0, 560); g.closePath(); g.fill();
      g.fillStyle = col; g.fillRect(0, 60, 700, 500); g.restore(); }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (time >= K.folders) {
        const dk = g.createLinearGradient(0, 0, W, H); dk.addColorStop(0, '#CDBF9F'); dk.addColorStop(1, '#B9A985'); g.fillStyle = dk; g.fillRect(0, 0, W, H);
        const k = ramp(time, K.folders, 1.4, out);
        folder(lerp(610, 200, k), 210, 1, ramp(time, K.rep, 0.6) > 0 ? mix('#E9DDC3', '#F4E7C6', ramp(time, K.rep, 0.6)) : '#E9DDC3');
        folder(lerp(610, 1020, k), 210, 1, ramp(time, K.tim, 0.6) > 0 ? mix('#E9DDC3', '#F2D9A0', ramp(time, K.tim, 0.6)) : '#E9DDC3');
        // what each folder holds: a map with lines; a calendar with one day marked
        const ia = ramp(time, K.rep, 0.6), ib = ramp(time, K.tim, 0.6);
        if (ia > 0) { const X = mapXf(550, 620, 0.2, 1, 0); g.save(); g.globalAlpha = ia; g.setTransform(...X.m); g.fillStyle = '#D9CBA9'; g.fill(india().all); g.strokeStyle = 'rgba(30,42,51,0.6)'; g.lineWidth = 1.2 / X.s; g.stroke(india().all); g.restore();
          g.save(); g.globalAlpha = ia; drawMesh(g, X, 1, 'rgba(30,42,51,0.4)'); g.restore(); }
        if (ib > 0) { g.save(); g.globalAlpha = ib; g.translate(1370, 620); g.fillStyle = '#FBF6EA'; g.fillRect(-110, -110, 220, 210); g.fillStyle = P.terra; g.fillRect(-110, -110, 220, 44);
          g.fillStyle = 'rgba(30,30,30,0.35)'; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) g.fillRect(-92 + c * 32, -48 + r * 34, 18, 18);
          g.strokeStyle = P.terra; g.lineWidth = 5; g.beginPath(); g.arc(-92 + 3 * 32 + 9, -48 + 2 * 34 + 9, 19, 0, 7); g.stroke(); g.restore(); }
        finish(g, time, 0.3, 0.05); tx.update(time); return;
      }
      g.fillStyle = P.mid; g.fillRect(0, 0, W, H);
      const push = ramp(time, K.amber, 6, (x) => x) * 0.035;
      const X = mapXf(1340, H / 2 + 40, 0.86 * (1 + push), 0.84, -0.1);
      const am = Object.fromEntries(RATIFIED.map((n, i) => [n, ramp(time, K.amber + i * 0.55, 0.5, out)]));
      const dimAll = ramp(time, K.stop, 0.8) * 0.55;
      drawIndia(g, X, { lift: 12, fill: (n) => mix(am[n] ? mix(P.mid2, P.amber, am[n]) : P.mid2, P.mid, dimAll) });
      // amber glow on the states that agreed
      const I = india();
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const n of RATIFIED) if (am[n] > 0) { const [x, y] = X.pt(...I.states[n].c); const gl = g.createRadialGradient(x, y, 0, x, y, 70); gl.addColorStop(0, rgba(P.amber, 0.35 * am[n] * (1 - dimAll))); gl.addColorStop(1, 'rgba(224,164,58,0)'); g.fillStyle = gl; g.fillRect(x - 70, y - 70, 140, 140); }
      g.restore();
      finish(g, time);
      const n = RATIFIED.filter((s) => am[s] >= 0.5).length;
      count.textContent = String(n);
      tx.update(time);
    }
    const tick = { v: 0 };
    tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start);
  };
})();
