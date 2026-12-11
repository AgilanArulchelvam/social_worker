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
    // review v1 (10 Dec): the map was bare for p21-p22; say it on screen
    tx.add('PASSED PARLIAMENT.<br>NOT YET LAW.', { left: '120px', top: '300px', width: '900px', font: '700 84px var(--font-display)', color: P.cream, lineHeight: '1.15', textShadow: '0 4px 30px rgba(16,30,39,0.95)' }, T(21) + 0.4, K.counter - 0.2);
    tx.add(`${NEEDED} OF ${STATES_TOTAL} STATES MUST AGREE`, Object.assign({ top: '200px' }, L), K.counter, K.stop - 0.2);
    const count = tx.add('0', { left: '120px', top: '290px', font: '700 150px var(--font-display)', color: P.amber, textShadow: '0 4px 24px rgba(16,30,39,0.9)' }, K.counter, K.stop - 0.2, 0);
    tx.add(`/ ${NEEDED} NEEDED`, { left: '230px', top: '360px', font: '600 56px var(--font-text)', color: 'rgba(232,223,204,0.8)' }, K.counter, K.stop - 0.2);
    tx.add('AT LEAST 7 AGREED (9 DEC 2026)', Object.assign({ top: '520px', color: P.amber }, L), K.amber + RATIFIED.length * 0.55 + 0.3, K.stop - 0.2);
    tx.add("PRESIDENT'S ASSENT: PENDING", Object.assign({ top: '600px', color: 'rgba(232,223,204,0.8)' }, L), K.amber + RATIFIED.length * 0.55 + 1.2, K.stop - 0.2);
    tx.add('THE PROCESS IS NOT COMPLETE', { left: '50%', top: '480px', marginLeft: '-700px', width: '1400px', textAlign: 'center', font: '600 84px var(--font-display)', color: P.cream, textShadow: '0 4px 30px rgba(16,30,39,0.95)' }, K.stop + 0.5, K.folders - 0.3);
    tx.add('Source: India TV; ETV Bharat; Greater Kashmir (as of 9 Dec 2026)', SRC(), K.counter + 0.5, K.folders - 0.3);
    const FL = { top: '300px', font: '700 64px var(--font-display)', color: '#1E2A33', textAlign: 'center', width: '640px' };
    tx.add('REPRESENTATION<div style="font:500 44px var(--font-text);color:#3D4A57;margin-top:10px">Delimitation · 132nd Amendment</div>', Object.assign({ left: '230px' }, FL), K.folders + 1.2);   // review v1: label the folders as they land
    tx.add('TIMING<div style="font:500 44px var(--font-text);color:#3D4A57;margin-top:10px">One Nation, One Election · 129th Amendment Bill</div>', Object.assign({ left: '1050px', width: '700px', whiteSpace: 'normal' }, FL), K.folders + 2.0);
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
        const ia = ramp(time, K.folders + 1.2, 0.6), ib = ramp(time, K.folders + 2.0, 0.6);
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
  // ======================================================================================================
  // Scenes s05-s16. Appended inside the IIFE of youtube-look1.js by the build step (shared helpers above).
  const run = (tl, t, END, frame) => { const tick = { v: 0 }; tl.fromTo(tick, { v: 0 }, { v: 1, duration: END, ease: 'none', immediateRender: true, onUpdate() { frame(this.time()); } }, t.start); };
  const setup = (layer, t) => ({ T: (n) => t.p(n) - t.start, END: t.end - t.start + 1.2, g: canvasIn(layer), tx: texts(layer) });
  const DARK = { font: '600 48px var(--font-text)', color: P.cream, textShadow: '0 2px 14px rgba(16,30,39,0.9)' };
  const INK = { font: '600 48px var(--font-text)', color: '#1E2A33' };
  const TITLE = (css) => Object.assign({ font: '700 64px var(--font-display)', color: P.cream, textShadow: '0 3px 20px rgba(16,30,39,0.9)' }, css);
  function paperBg(g, time, tint = '#D8CBAE') {
    const dk = g.createLinearGradient(0, 0, W, H); dk.addColorStop(0, mix(tint, '#FFFFFF', 0.12)); dk.addColorStop(1, mix(tint, '#000000', 0.12)); g.fillStyle = dk; g.fillRect(0, 0, W, H);
    const lp = g.createRadialGradient(W * 0.2, -80, 80, W * 0.2, -80, 1500); lp.addColorStop(0, 'rgba(255,240,205,0.45)'); lp.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = lp; g.fillRect(0, 0, W, H);
  }
  function nightBg(g) { const b = g.createRadialGradient(W / 2, H * 0.4, 100, W / 2, H * 0.5, 1300); b.addColorStop(0, '#1B3241'); b.addColorStop(1, P.mid); g.fillStyle = b; g.fillRect(0, 0, W, H); }
  // a faceless figure standing at (x, y), h px tall (ARCHITECTURE §7a: no faces)
  function figure(g, x, y, h, coat, o = {}) {
    const u = h / 100, sw = o.step || 0;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(20,20,30,0.25)'; g.beginPath(); g.ellipse(h * 0.08, 0, h * 0.2, h * 0.04, 0, 0, 7); g.fill();
    g.lineCap = 'round'; g.strokeStyle = '#2E3640'; g.lineWidth = 9 * u;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5 * u, -44 * u); g.lineTo(s * 6 * u + Math.sin(sw) * s * 7 * u, -2 * u); g.stroke(); }
    g.fillStyle = coat; g.beginPath(); g.moveTo(-15 * u, -76 * u); g.quadraticCurveTo(0, -82 * u, 15 * u, -76 * u); g.lineTo(17 * u, -40 * u); g.lineTo(-17 * u, -40 * u); g.closePath(); g.fill();
    g.strokeStyle = mix(coat, '#000000', 0.25); g.lineWidth = 7.5 * u;
    const arm = o.arm || 0;
    g.beginPath(); g.moveTo(-14 * u, -72 * u); g.lineTo(-17 * u, -44 * u); g.stroke();
    g.beginPath(); g.moveTo(14 * u, -72 * u); g.lineTo(lerp(17, 34, arm) * u, lerp(-44, -66, arm) * u); g.stroke();
    g.fillStyle = o.skin || '#B57A55'; g.beginPath(); g.ellipse(0, -90 * u, 9.5 * u, 10.5 * u, 0, 0, 7); g.fill();
    g.fillStyle = '#2A211C'; g.beginPath(); g.ellipse(0, -95 * u, 10 * u, 6.5 * u, 0, Math.PI, 2 * Math.PI); g.fill();
    g.restore();
  }
  function ballotBox(g, x, y, s, col, label) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(20,20,30,0.3)'; g.beginPath(); g.ellipse(10, 4, 110, 18, 0, 0, 7); g.fill();
    g.fillStyle = mix(col, '#000000', 0.25); g.beginPath(); g.moveTo(-90, -150); g.lineTo(-60, -180); g.lineTo(120, -180); g.lineTo(90, -150); g.closePath(); g.fill();
    g.fillStyle = col; g.fillRect(-90, -150, 180, 150);
    g.fillStyle = mix(col, '#000000', 0.4); g.fillRect(90, -150, 30, 150); g.beginPath(); g.moveTo(90, -150); g.lineTo(120, -180); g.lineTo(120, -30); g.lineTo(90, 0); g.closePath(); g.fill();
    g.fillStyle = '#1C1B1A'; g.fillRect(-20, -172, 70, 8);
    g.restore();
  }
  function placeOutline(name) { const p = SW.data.places.places[name]; must(p, 'no place ' + name); return { p: new Path2D(p.d), box: p.box, nb: Object.values(p.neighbours || {}).map((d) => new Path2D(d)) }; }
  function drawPlace(g, pl, cx, cy, w, fill, o = {}) {
    const s = w / pl.box[0];
    g.save(); g.translate(cx - w / 2, cy - (pl.box[1] * s) / 2); g.scale(s, s);
    if (o.nb !== false) { g.fillStyle = 'rgba(232,223,204,0.08)'; g.strokeStyle = 'rgba(232,223,204,0.2)'; g.lineWidth = 1.2 / s; for (const n of pl.nb) { g.fill(n); g.stroke(n); } }
    g.fillStyle = fill; g.fill(pl.p); g.strokeStyle = o.stroke || 'rgba(232,223,204,0.8)'; g.lineWidth = 1.6 / s; g.stroke(pl.p);
    g.restore();
  }
  function card(g, x, y, w, h, col, a = 1, rot = 0) {
    g.save(); g.globalAlpha = a; g.translate(x + w / 2, y + h / 2); g.rotate(rot);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-w / 2 + 14, -h / 2 + 18, w, h);
    g.fillStyle = col; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 14); g.fill(); g.restore();
  }
  function parliamentAt(g, time, s, gy) {   // generic domed civic building with forecourt and lamps; not a likeness
    g.fillStyle = '#2A2630'; g.fillRect(0, gy, W, H - gy);
    for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
      const px = W / 2 + side * (560 + j * 250), py = gy + 40 + j * 60, hgt = 170 + j * 60;
      g.fillStyle = '#121016'; g.fillRect(px - 5, py - hgt, 10, hgt);
      const lg = g.createRadialGradient(px, py - hgt, 2, px, py - hgt, 70); lg.addColorStop(0, 'rgba(255,214,150,0.95)'); lg.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = lg; g.fillRect(px - 90, py - hgt - 90, 180, 180);
    }
    g.save(); g.translate(W / 2, gy); g.scale(s, s);
    g.fillStyle = '#2A2A33'; g.fillRect(-760, -120, 1520, 120);
    g.fillStyle = '#3A3640'; g.fillRect(-700, -310, 1400, 190);
    g.fillStyle = '#4C4650'; for (let i = 0; i < 36; i++) g.fillRect(-680 + i * 38.5, -295, 14, 170);
    g.fillStyle = '#2E2B35'; g.fillRect(-720, -330, 1440, 24);
    g.beginPath(); g.ellipse(0, -330, 220, 150, 0, Math.PI, 2 * Math.PI); g.fillStyle = '#3C3742'; g.fill();
    g.fillStyle = 'rgba(255,205,130,0.75)'; for (let i = 0; i < 18; i++) g.fillRect(-660 + i * 77, -200, 16, 40);
    g.restore();
  }

  // ---- s05_history (p29-p39) ---------------------------------------------------------------------------------
  SW.SCENES.s05_history = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { joint: T(31), peel: T(33), snap: T(34), y71: T(35), apart: T(36), booth: T(38) };
    const YEARS = ['1951–52', '1957', '1962', '1967'];   // C8
    const X0 = 260, DX = 300, LS = 480, SA = 700;
    tx.add('LOK SABHA', { left: '120px', top: (LS - 110) + 'px', ...INK, font: '700 48px var(--font-text)' }, K.joint - 1, K.booth - 0.3);
    tx.add('STATE ASSEMBLIES', { left: '120px', top: (SA + 50) + 'px', ...INK, font: '700 48px var(--font-text)' }, K.joint - 1, K.booth - 0.3);
    tx.add('1951–52 · 1957 · 1962 · 1967: MOSTLY HELD TOGETHER', { left: '120px', top: '120px', ...INK, font: '700 52px var(--font-display)' }, K.joint + 1.2, K.peel - 0.2);
    tx.add('1968–69: SOME ASSEMBLIES DISSOLVED EARLY', { left: '120px', top: '120px', ...INK, font: '700 52px var(--font-display)', color: '#8A3B2A' }, K.peel, K.snap - 0.2);
    tx.add('1970: LOK SABHA DISSOLVED EARLY', { left: '120px', top: '120px', ...INK, font: '700 52px var(--font-display)', color: '#8A3B2A' }, K.snap, K.y71 - 0.2);
    tx.add('MARCH 1971: FRESH NATIONAL ELECTION', { left: '120px', top: '120px', ...INK, font: '700 52px var(--font-display)' }, K.y71, K.booth - 0.3);
    tx.add('TOGETHER ≠ ONE VOTING DAY', TITLE({ left: '120px', top: '110px' }), K.booth + 0.4);
    tx.add('Source: PRS Legislative Research; High-Level Committee report, 2024; Wikipedia', SRC({ color: '#3D4A57', textShadow: 'none' }), K.joint, K.booth - 0.3);
    const PEEL = [[0.0, 2.3], [0.5, 1.4], [0.9, 3.1], [1.4, 2.0], [1.9, 2.7]];   // illustrative: some assemblies drift off, at different times
    function marker(x, y, label, col, a) {
      g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(60,40,20,0.3)'; g.fillRect(x - 54, y - 30, 116, 68);
      g.fillStyle = col; g.fillRect(x - 58, y - 36, 116, 68); g.fillStyle = '#1E2A33'; g.font = '600 30px Inter Variable'; g.textAlign = 'center'; g.fillText(label, x, y + 8); g.restore();
    }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (time >= K.booth) {
        nightBg(g);
        const X = mapXf(1420, 560, 0.62, 0.86, -0.1);
        const ph = ((time - K.booth) / 2.2) % 3;
        const I = india(), keys = Object.keys(I.states);
        drawIndia(g, X, { neighbours: false, lift: 8, fill: (n) => { const k = keys.indexOf(n) % 3; return k === Math.floor(ph) ? mix(P.mid2, P.ochre, 0.55) : P.mid2; } });
        ballotBox(g, 360, 820, 1, '#4F6A78'); ballotBox(g, 700, 820, 1, '#4F6A78');
        const step = ramp(time, K.booth + 0.5, 1.6);
        figure(g, lerp(240, 530, step), 860, 330, P.ochre, { step: time * 7 * (step < 1 ? 1 : 0), arm: ramp(time, K.booth + 2.4, 0.4) });
        for (const [bx, d] of [[360, 2.6], [700, 3.4]]) { const k = ramp(time, K.booth + d, 0.5, out); if (k > 0 && k < 1) { g.fillStyle = '#FBF6EA'; g.fillRect(bx - 18, 560 + k * 60, 44, 56); } }
        finish(g, time); tx.update(time); return;
      }
      paperBg(g, time);
      const camX = -Math.min(time, K.booth) * 6;
      g.save(); g.translate(camX, 0);
      const shake = time > K.snap && time < K.snap + 0.45 ? Math.sin(time * 90) * 8 * (1 - (time - K.snap) / 0.45) : 0;
      g.translate(0, shake);
      const apart = ramp(time, K.apart, 2.5) * 50;
      // the two paper tracks
      for (const [y, dy] of [[LS, -apart], [SA, apart]]) { g.fillStyle = 'rgba(60,40,20,0.22)'; g.fillRect(100, y + dy - 6, 2400, 24); g.fillStyle = '#F1E7D1'; g.fillRect(96, y + dy - 12, 2400, 24); }
      // the Lok Sabha track breaks at 1970
      const sx = X0 + 4 * DX + 60, sk = ramp(time, K.snap, 0.3, out);
      if (sk > 0) { g.fillStyle = '#D8CBAE'; g.fillRect(sx - 14 * sk, LS - apart - 16, 28 * sk, 34); }
      YEARS.forEach((y, i) => {
        const a = ramp(time, K.joint + i * 0.6, 0.4, out), x = X0 + i * DX;
        marker(x, LS - apart, y, '#E8D9B5', a);
        const pl = PEEL[i] && i === 3 ? 0 : 0;   // the joint years stay joint
        marker(x, SA + apart, y, '#E8D9B5', a);
      });
      // 1968-69: some assembly markers drift off to their own dates (staggered, not all at once)
      PEEL.forEach(([d, shift], i) => { const k = ramp(time, K.peel + d, 1.2); if (k <= 0) return;
        marker(X0 + 3 * DX + 120 + i * 70 + k * shift * 120, SA + apart + 70 + (i % 2) * 50, '', '#C99F86', clamp(k * 2)); });
      if (time > K.snap) marker(X0 + 4 * DX + 20, LS - apart, '1970', '#E5A08C', ramp(time, K.snap, 0.3));
      marker(X0 + 5 * DX + 40, LS - apart, '1971', '#E8D9B5', ramp(time, K.y71, 0.4, out));
      g.restore();
      const pj = g.createRadialGradient(0, H / 2, 50, 0, H / 2, 1400); pj.addColorStop(0, 'rgba(255,236,190,0.18)'); pj.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = pj; g.fillRect(0, 0, W, H);
      dust(g, time, 'proj', 50, [0, 200, 1400, 600], '#FFF2D0');
      finish(g, time, 0.3, 0.06); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- s06_control_room (p40-p44) -----------------------------------------------------------------------------
  SW.SCENES.s06_control_room = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { deploy: T(42), repeat: T(43), desks: T(44) };
    tx.add('POLLING STATIONS · STAFF · SECURITY · MACHINES', { left: '120px', top: '96px', ...INK, font: '700 50px var(--font-display)' }, K.deploy, K.repeat - 0.1);
    tx.add('AGAIN AND AGAIN', TITLE({ left: '120px', top: '96px', color: '#1E2A33', textShadow: 'none' }), K.repeat, K.desks - 0.2);
    tx.add('HIGH COSTS · OFFICIALS DIVERTED', { left: '120px', top: '96px', ...INK, font: '700 56px var(--font-display)' }, K.desks + 0.3);
    tx.add('Source: PRS (Law Commission; Standing Committee)', SRC({ color: '#3D4A57', textShadow: 'none' }), K.desks + 0.3);
    const iso = (x, y, z = 0) => [960 + (x - y) * 52, 300 + (x + y) * 30 - z];
    function box(x, y, w, d, h, top, side, front, s = 1) {
      if (s <= 0) return; h *= s;
      const p = (a, b, c) => iso(a, b, c);
      const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fill(); };
      poly([p(x, y + d, 0), p(x + w, y + d, 0), p(x + w + 0.6, y + d + 0.6, 0), p(x + 0.6, y + d + 0.6, 0)], 'rgba(40,40,60,0.18)');
      poly([p(x, y + d, 0), p(x + w, y + d, 0), p(x + w, y + d, h), p(x, y + d, h)], front);
      poly([p(x + w, y, 0), p(x + w, y + d, 0), p(x + w, y + d, h), p(x + w, y, h)], side);
      poly([p(x, y, h), p(x + w, y, h), p(x + w, y + d, h), p(x, y + d, h)], top);
    }
    const GROUPS = [
      { n: 'booths', items: [[1, 1], [3, 1], [5, 1], [1, 3], [3, 3]], col: ['#EFE4CC', '#C9B994', '#DCCDAA'], dims: [1.2, 1.2, 40], d: 0 },
      { n: 'buses', items: [[8, 2], [8, 4.5]], col: ['#E0A43A', '#B07F27', '#C8902E'], dims: [3, 1.2, 46], d: 0.6, moveX: true },
      { n: 'vans', items: [[1, 6.5], [4, 6.5]], col: ['#5B7F95', '#3E5A6B', '#4D6E82'], dims: [2.2, 1.1, 40], d: 1.2, moveX: true },
      { n: 'crates', items: [[7, 7], [8, 7], [7, 8], [9, 8]], col: ['#B58A5A', '#8D6A45', '#A07A50'], dims: [0.8, 0.8, 26], d: 1.8 },
    ];
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      paperBg(g, time, '#CBD3C4');
      g.save(); g.translate(-time * 3, 0);
      // ground grid
      g.strokeStyle = 'rgba(30,42,51,0.12)'; g.lineWidth = 1.5;
      for (let i = -2; i <= 14; i++) { g.beginPath(); g.moveTo(...iso(i, -2)); g.lineTo(...iso(i, 14)); g.stroke(); g.beginPath(); g.moveTo(...iso(-2, i)); g.lineTo(...iso(14, i)); g.stroke(); }
      // the office: desks with officials (p44 they leave)
      for (let i = 0; i < 4; i++) { const dx = 10.5 + (i % 2) * 1.8, dy = -1 + Math.floor(i / 2) * 1.8;
        box(dx, dy, 1.2, 0.8, 22, '#8C7A62', '#6E5F4C', '#7D6C57');
        const leave = ramp(time, K.desks + i * 0.3, 1.2); if (leave < 1) { const [fx, fy] = iso(dx + 0.6, dy + 1.4 + leave * 4); g.globalAlpha = 1 - leave; figure(g, fx, fy, 70, '#4F6A78', { step: leave > 0 ? time * 8 : 0 }); g.globalAlpha = 1; } }
      // groups deploy at p42; p43 pack away and unpack twice, faster
      const cyc = (tt) => { if (tt < K.repeat) return ramp(tt, K.deploy, 0.8, out);
        const r = tt - K.repeat; const c1 = r < 1.4 ? 1 - ramp(r, 0, 0.6) + ramp(r, 0.7, 0.6, out) : 1; const r2 = r - 1.6; const c2 = r2 > 0 && r2 < 1 ? 1 - ramp(r2, 0, 0.4) + ramp(r2, 0.5, 0.4, out) : 1; return Math.min(c1, c2); };
      const objs = [];
      for (const G of GROUPS) G.items.forEach(([x, y], i) => { const s = cyc(time - G.d - i * 0.15); const ox = G.moveX ? (1 - s) * 4 : 0; objs.push({ k: x + y, f: () => box(x + ox, y, G.dims[0], G.dims[1], G.dims[2], ...G.col, Math.max(0.001, s)) }); });
      objs.sort((a, b) => a.k - b.k).forEach((o) => o.f());
      // staff walking between booths
      for (let i = 0; i < 6; i++) { const k = ramp(time, K.deploy + 0.4 + i * 0.25, 2.5, (x) => x); if (k <= 0) continue; const [fx, fy] = iso(lerp(9, 2 + i * 0.6, k), 5.2 + (i % 3) * 0.3); figure(g, fx, fy, 56, i % 2 ? '#3E5A6B' : '#C85C43', { step: time * 8 }); }
      g.restore();
      dust(g, time, 'iso', 40, [0, 300, W, 700], '#FFF6DC');
      finish(g, time, 0.28, 0.05); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- s07_mcc (p45-p51) -------------------------------------------------------------------------------------
  SW.SCENES.s07_mcc = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { band: T(46), strips: T(47), card: T(48), scale: T(50) };
    tx.add('MODEL CODE OF CONDUCT', { left: '120px', top: '96px', ...INK, font: '700 60px var(--font-display)' }, T(45), K.strips - 0.2);
    tx.add('election rules that limit new announcements', { left: '120px', top: '180px', ...INK, font: '500 46px var(--font-text)', color: '#3D4A57' }, T(46) - 0.5, K.strips - 0.2);
    tx.add('REPEATED ELECTIONS', { left: '160px', top: '200px', ...INK, font: '700 48px var(--font-text)' }, K.strips, K.card - 0.2);
    tx.add('ONE SHARED CYCLE', { left: '1060px', top: '200px', ...INK, font: '700 48px var(--font-text)' }, K.strips, K.card - 0.2);
    tx.add('POSSIBLE REDUCTION IN REPEATED DEPLOYMENT', { left: '120px', top: '96px', ...INK, font: '700 50px var(--font-display)' }, K.strips + 1, K.card - 0.2);
    tx.add('HIGH-LEVEL COMMITTEE SAID:', { left: '440px', top: '250px', ...INK, font: '700 52px var(--font-display)', color: '#5A4210' }, K.card + 0.3, K.scale - 0.2);
    ['stability', 'less policy paralysis', 'lower costs', 'more voters taking part'].forEach((s, i) => tx.add('· ' + s, { left: '480px', top: 340 + i * 76 + 'px', ...INK, font: '600 48px var(--font-text)' }, K.card + 0.8 + i * 0.35, K.scale - 0.2));
    tx.add('A PROPOSAL, NOT A RESULT', { left: '480px', top: '680px', ...INK, font: '700 44px var(--font-text)', color: '#8A6A1E' }, K.card + 2.4, K.scale - 0.2);
    tx.add('EFFICIENCY', { left: '330px', top: '300px', ...INK, font: '700 56px var(--font-display)' }, K.scale + 0.6);
    tx.add('DEMOCRACY', { left: '1270px', top: '300px', ...INK, font: '700 56px var(--font-display)' }, K.scale + 0.6);
    tx.add('ADMINISTRATIVE SAVINGS ≠ GUARANTEED GROWTH', { left: '50%', marginLeft: '-640px', width: '1280px', textAlign: 'center', top: '820px', ...INK, font: '700 48px var(--font-text)' }, K.scale + 1.6);
    tx.add('Source: PRS Legislative Research; High-Level Committee report, 2024', SRC({ color: '#3D4A57', textShadow: 'none' }), T(45) + 0.5, K.scale - 0.2);
    function desk(x, y, s, paused) { g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = 'rgba(60,40,20,0.25)'; g.fillRect(-150, 20, 320, 20); g.fillStyle = '#8C7A62'; g.fillRect(-160, -10, 320, 30);
      g.fillStyle = '#FBF6EA'; g.fillRect(-90, -60, 110, 50); g.fillStyle = paused ? 'rgba(30,42,51,0.2)' : '#5E9C6B'; g.fillRect(40, -90, 70, 80); g.restore(); }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); paperBg(g, time);
      const dr = time * 0.8;
      if (time < K.strips) {
        desk(W / 2 + dr, 640, 2.2, ramp(time, K.band, 0.4) > 0.5);
        const k = ramp(time, K.band, 0.5, back); if (k > 0) { g.fillStyle = rgba(P.terra, 0.82); g.fillRect(W / 2 - 420 + dr, lerp(-200, 470, k), 840, 90); g.fillStyle = P.cream; g.font = '700 54px Inter Variable'; g.textAlign = 'center'; g.fillText('PAUSED', W / 2 + dr, lerp(-200, 470, k) + 64); g.textAlign = 'left'; }
      } else if (time < K.card) {
        for (const [x0, n] of [[140, 5], [1040, 1]]) { g.fillStyle = 'rgba(60,40,20,0.2)'; g.fillRect(x0 + 10, 330, 740, 520); g.fillStyle = '#F4ECDB'; g.fillRect(x0, 320, 740, 520);
          g.strokeStyle = 'rgba(30,42,51,0.25)'; g.lineWidth = 2; for (let y = 0; y < 5; y++) { g.beginPath(); g.moveTo(x0 + 30, 400 + y * 92); g.lineTo(x0 + 710, 400 + y * 92); g.stroke(); }
          for (let i = 0; i < n; i++) { const k = ramp(time, K.strips + 0.4 + i * 0.45, 0.35, back); if (k > 0) { g.fillStyle = rgba(P.terra, 0.8); g.fillRect(x0 + 40 + ((i * 137) % 560), 380 + (n === 1 ? 2 : i % 5) * 92, 110 * k, 60); } } }
      } else if (time < K.scale) {
        card(g, 400, 220, 1120, 560, '#F2D9A0', ramp(time, K.card, 0.5, out));
      } else {
        const tilt = Math.sin(time * 1.3) * 0.06;   // not settling
        g.save(); g.translate(W / 2, 520); g.fillStyle = '#3D4A57'; g.fillRect(-10, 0, 20, 260); g.fillRect(-120, 250, 240, 24);
        g.rotate(tilt); g.fillRect(-520, -8, 1040, 16);
        for (const sx of [-480, 480]) { g.strokeStyle = '#3D4A57'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx - 90, 150); g.moveTo(sx, 0); g.lineTo(sx + 90, 150); g.stroke(); g.fillStyle = '#B9A985'; g.beginPath(); g.ellipse(sx, 150, 120, 22, 0, 0, 7); g.fill(); }
        g.restore();
      }
      finish(g, time, 0.28, 0.05); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- s08_voter (p52-p58) -------------------------------------------------------------------------------------
  SW.SCENES.s08_voter = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { walk: T(53), marks: T(54), fed: T(56), banners: T(57) };
    tx.add('AN EXAMPLE VOTER', { left: '120px', top: '96px', ...INK, font: '700 52px var(--font-display)' }, K.walk, K.banners);
    tx.add('LOK SABHA', { left: '560px', top: '430px', ...INK, font: '700 46px var(--font-text)' }, K.marks - 0.6, K.banners);
    tx.add('STATE ASSEMBLY', { left: '1110px', top: '430px', ...INK, font: '700 46px var(--font-text)' }, K.marks - 0.6, K.banners);
    tx.add('FEDERAL: power shared between the centre and the states', { left: '120px', top: '180px', ...INK, font: '500 46px var(--font-text)', color: '#3D4A57' }, K.fed, K.banners);
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#F3E6CC'); sky.addColorStop(1, '#D9C7A4'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      const cam = 1 + Math.min(time, END) * 0.0012; g.save(); g.translate(W / 2, H / 2); g.scale(cam, cam); g.translate(-W / 2, -H / 2);
      // street behind: hazy building row (generic)
      for (let i = 0; i < 9; i++) { const x = i * 230 - 40, h = 260 + ((i * 97) % 140); g.fillStyle = mix(['#E3CDA8', '#D9BE9A', '#E8D6B7'][i % 3], '#F3E6CC', 0.45); g.fillRect(x, 560 - h, 210, h);
        g.fillStyle = 'rgba(90,70,50,0.18)'; for (let w = 0; w < 3; w++) g.fillRect(x + 30 + w * 60, 560 - h + 40, 30, 46); }
      g.fillStyle = '#C9B48E'; g.fillRect(0, 560, W, H - 560);
      // the booth: an open stall with a screen
      g.fillStyle = '#7A6852'; g.fillRect(470, 360, 980, 24); g.fillRect(470, 384, 18, 420); g.fillRect(1432, 384, 18, 420);
      ballotBox(g, 680, 820, 1.1, '#4F6A78'); ballotBox(g, 1240, 820, 1.1, '#4F6A78');
      // the voter walks in, then marks two different choices
      const w = ramp(time, K.walk, 2.6);
      const vx = lerp(-80, 960, w); figure(g, vx, 880, 420, '#8A7BA8', { step: w < 1 ? time * 7 : 0, arm: ramp(time, K.marks, 0.4) * (1 - ramp(time, K.marks + 2.2, 0.4)) });
      const m1 = ramp(time, K.marks + 0.3, 0.5, out), m2 = ramp(time, K.marks + 1.3, 0.5, out);
      for (const [bx, m, col] of [[680, m1, P.ochre], [1240, m2, P.blue]]) if (m > 0) { g.fillStyle = '#FBF6EA'; g.fillRect(bx - 50, 540 - m * 40, 100, 120); g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.moveTo(bx - 22, 600 - m * 40); g.lineTo(bx - 4, 620 - m * 40); g.lineTo(bx + 28, 576 - m * 40); g.stroke(); }
      // national campaign banners unroll across the street, over both boxes
      for (let i = 0; i < 3; i++) { const k = ramp(time, K.banners + i * 0.4, 1.0, out); if (k <= 0) continue;
        g.fillStyle = rgba(P.terra, 0.88); g.fillRect(160 + i * 560, 150 + (i % 2) * 40, 500, 200 * k);
        g.fillStyle = 'rgba(255,246,228,0.85)'; g.fillRect(200 + i * 560, 190 + (i % 2) * 40, 420, 26 * k); g.fillRect(200 + i * 560, 236 + (i % 2) * 40, 300, 18 * k); }
      // the second choice wavers (never changes on screen)
      g.restore();
      g.fillStyle = 'rgba(16,30,39,0.08)'; g.fillRect(0, 0, 120, H);   // near-lens post, out of focus
      dust(g, time, 'street', 40, [0, 100, W, 700], '#FFF6DC');
      finish(g, time, 0.3, 0.05); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- s09_study (p59-p66) ---------------------------------------------------------------------------------------
  SW.SCENES.s09_study = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { card: T(59), stat: T(60), tiles: T(61), dev: T(62), stamp: T(64) };
    const BLUE = '#2D5C8F';
    tx.add('JOURNAL OF COMPARATIVE ECONOMICS · DECEMBER 2025', { left: '360px', top: '170px', font: '700 46px var(--font-text)', color: '#DCE8F6', letterSpacing: '0.04em' }, K.card + 0.4);
    const stat = tx.add('21% HIGHER PROBABILITY', { left: '360px', top: '260px', font: '700 104px var(--font-display)', color: P.cream, transformOrigin: '0 50%' }, K.stat, 1e9, 0);
    tx.add('of the same party winning across national and state tiers', { left: '360px', top: '420px', font: '500 48px var(--font-text)', color: '#DCE8F6' }, K.stat + 0.4);
    tx.add('More straight-ticket voting', { left: '380px', top: '560px', font: '600 46px var(--font-text)', color: P.cream }, K.tiles);
    tx.add('Small rise in turnout', { left: '1040px', top: '560px', font: '600 46px var(--font-text)', color: P.cream }, K.tiles + 0.4);
    tx.add('No effect on development outcomes', { left: '380px', top: '680px', font: '600 46px var(--font-text)', color: P.cream }, K.dev);
    tx.add('A RESEARCH FINDING, NOT A FORECAST', { left: '50%', marginLeft: '-560px', width: '1120px', textAlign: 'center', top: '820px', font: '800 52px var(--font-text)', color: '#F4D7A0', letterSpacing: '0.05em' }, K.stamp);
    tx.add('Source: Balasubramaniam, Bhatiya and Das, J. Comparative Economics 53(4), 2025', SRC(), K.card + 0.8);
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#0C1820'; g.fillRect(0, 0, W, H);
      const lt = g.createRadialGradient(W / 2, H * 0.55, 60, W / 2, H * 0.55, 1100); lt.addColorStop(0, 'rgba(120,170,230,0.28)'); lt.addColorStop(1, 'rgba(120,170,230,0)'); g.fillStyle = lt; g.fillRect(0, 0, W, H);
      const k = ramp(time, K.card, 0.8, out);
      if (k > 0) { card(g, 300, lerp(1200, 130, k), 1320, 820, BLUE, 1);
        for (const [x, y, w, d] of [[350, 540, 620, K.tiles], [1010, 540, 560, K.tiles + 0.4], [350, 660, 900, K.dev]]) { const a = ramp(time, d, 0.4, out); if (a > 0) { g.fillStyle = `rgba(16,40,70,${0.6 * a})`; g.beginPath(); g.roundRect(x, y, w, 96, 10); g.fill(); } } }
      const glow = ramp(time, K.stat, 0.5); if (glow > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(800, 330, 20, 800, 330, 600); gl.addColorStop(0, `rgba(160,200,255,${0.16 * glow})`); gl.addColorStop(1, 'rgba(160,200,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); g.restore(); }
      finish(g, time); tx.update(time);
      stat.style.transform = `scale(${(1 + ramp(time, K.stat, 8, (x) => x) * 0.02).toFixed(4)})`;
    }
    run(tl, t, END, frame);
  };

  // ---- s10_sweden (p67-p70) / s11_south_africa (p71-p78) ----------------------------------------------------------
  function globe(g, time, cx, cy, r, lon) {
    const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); gr.addColorStop(0, '#2C5568'); gr.addColorStop(1, '#10222E'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.strokeStyle = 'rgba(232,223,204,0.18)'; g.lineWidth = 1.5;
    for (let la = -60; la <= 60; la += 30) { const y = cy - Math.sin(la * Math.PI / 180) * r; const w = Math.cos(la * Math.PI / 180) * r; g.beginPath(); g.ellipse(cx, y, w, w * 0.12, 0, 0, 7); g.stroke(); }
    for (let lo = 0; lo < 180; lo += 30) { const a = ((lo + lon) % 180) * Math.PI / 180; g.beginPath(); g.ellipse(cx, cy, Math.abs(Math.cos(a)) * r, r, 0, 0, 7); g.stroke(); }
    g.restore(); g.strokeStyle = 'rgba(232,223,204,0.4)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
  }
  function layers(g, pl, cx, cy, w, cols, ks) {   // levels of government as separate lifted layers (never merged)
    cols.forEach((c, i) => { const k = ks[i]; if (k <= 0) return; g.save(); g.globalAlpha = 0.95; g.translate(0, -i * 90 * k); g.transform(1, 0, -0.35, 0.5, cy * 0.35, cy * 0.5);
      drawPlace(g, pl, cx, cy, w, c, { nb: false, stroke: 'rgba(255,246,228,0.9)' }); g.restore(); });
  }
  function ballotPaper(g, x, y, col, k, rot) { if (k <= 0) return; g.save(); g.translate(x, lerp(-200, y, k)); g.rotate(rot * k);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-56, -76, 124, 164); g.fillStyle = col; g.fillRect(-62, -82, 124, 164);
    g.fillStyle = 'rgba(30,30,30,0.25)'; for (let i = 0; i < 5; i++) g.fillRect(-44, -56 + i * 26, 88, 8); g.restore(); }

  SW.SCENES.s10_sweden = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { globe: T(68), lift: T(69), ballots: T(70) };
    const SE = placeOutline('Sweden');
    tx.add('SWEDEN', TITLE({ left: '120px', top: '96px' }), K.globe);
    tx.add('EVERY 4 YEARS · SAME DAY', { left: '120px', top: '190px', ...DARK }, K.lift);
    ['RIKSDAG', 'REGION', 'MUNICIPALITY'].forEach((s, i) => tx.add(s, { left: '1420px', top: 560 - i * 130 + 'px', ...DARK, font: '700 46px var(--font-text)' }, K.lift + 0.4 + i * 0.4, K.ballots - 0.2));
    tx.add('SEPARATE BALLOTS', { left: '120px', top: '270px', ...DARK, color: P.ochre }, K.ballots + 0.6);
    tx.add('Source: Swedish Election Authority; Sveriges Riksdag', SRC(), K.lift);
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); nightBg(g);
      if (time < K.lift) { globe(g, time, W / 2, H / 2 + 40, 360, time * 28); finish(g, time); tx.update(time); return; }
      const ks = [0, 1, 2].map((i) => ramp(time, K.lift + i * 0.4, 0.8, out));
      const sh = (1 - ramp(time, K.ballots, 0.6)) * 0 + ramp(time, K.ballots, 1.2) * -200;
      layers(g, SE, 820 + sh, 640, 520, ['#3E6E8E', '#2E5C76', '#E0B64A'].reverse(), ks);
      [['#F2D24B', 0], ['#5B8FC9', 0.25], ['#F5F0E6', 0.5]].forEach(([c, d], i) => ballotPaper(g, 1240 + i * 180, 720, c, ramp(time, K.ballots + d, 0.6, back), (i - 1) * 0.08));
      finish(g, time); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  SW.SCENES.s11_south_africa = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { layers: T(72), ballots: T(73), three: T(75), slot: T(78) };
    const ZA = placeOutline('South Africa'), SE = placeOutline('Sweden');
    tx.add('SOUTH AFRICA', TITLE({ left: '120px', top: '96px' }), T(71), K.three - 0.2);
    tx.add('EVERY 5 YEARS · NATIONAL + PROVINCIAL', { left: '120px', top: '190px', ...DARK }, K.layers, K.three - 0.2);
    tx.add('2024: SEPARATE BALLOT PAPERS', { left: '120px', top: '270px', ...DARK, color: P.ochre }, K.ballots + 0.5, K.three - 0.2);
    tx.add('Source: SAnews (South African Government); Wikipedia', SRC(), K.layers, K.three - 0.2);
    tx.add('DIFFERENT SYSTEMS. NOT COPIES OF INDIA.', TITLE({ left: '50%', marginLeft: '-720px', width: '1440px', textAlign: 'center', top: '96px' }), K.three + 0.5);
    ['INDIA', 'SWEDEN', 'SOUTH AFRICA'].forEach((s, i) => tx.add(s, { left: 200 + i * 540 + 'px', top: '760px', width: '480px', textAlign: 'center', ...DARK, font: '700 48px var(--font-text)' }, K.three + 0.3 + i * 0.2));
    tx.add('SAFEGUARDS?', { left: '200px', top: '850px', width: '480px', textAlign: 'center', ...DARK, font: '700 52px var(--font-display)', color: P.ochre }, K.slot);
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); nightBg(g);
      if (time < K.three) {
        const ks = [0, 1].map((i) => ramp(time, K.layers + i * 0.5, 0.8, out));
        layers(g, ZA, 820, 700, 600, ['#3E6E8E', '#C8902E'].reverse(), [1, ks[1]].map((v, i) => (i === 0 ? Math.max(0.001, ramp(time, 0, 0.6)) : v)));
        [['#5B8FC9', 0], ['#E8955A', 0.25], ['#E7A3B8', 0.5]].forEach(([c, d], i) => ballotPaper(g, 1300 + i * 170, 720, c, ramp(time, K.ballots + d, 0.6, back), (i - 1) * 0.08));
      } else {
        const k = ramp(time, K.three, 0.8, out);
        // three bases of different shapes: different systems
        const bases = [[440, 'round'], [980, 'square'], [1520, 'hex']];
        bases.forEach(([x, sh], i) => { g.save(); g.globalAlpha = k; g.fillStyle = '#2A4250'; g.beginPath();
          if (sh === 'round') g.ellipse(x, 700, 200, 46, 0, 0, 7); else if (sh === 'square') g.rect(x - 190, 660, 380, 80); else { for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3; g.lineTo(x + Math.cos(a) * 210, 700 + Math.sin(a) * 50); } g.closePath(); }
          g.fill(); g.restore(); });
        g.globalAlpha = k;
        drawIndia(g, mapXf(440, 480, 0.3, 1, 0), { neighbours: false });
        drawPlace(g, SE, 980, 470, 170, '#2E5C76', { nb: false }); drawPlace(g, ZA, 1520, 500, 320, '#2E5C76', { nb: false });
        g.globalAlpha = 1;
        const sk = ramp(time, K.slot, 0.8, out); if (sk > 0) { g.setLineDash([14, 10]); g.strokeStyle = rgba(P.ochre, sk); g.lineWidth = 4; g.strokeRect(210, 835, 460 * sk, 90); g.setLineDash([]); }
      }
      finish(g, time); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- s12_falls (p79-p87) / s13_deferral (p88-p95) ---------------------------------------------------------------
  const YX = (y) => 260 + (y - 2029) * 280;   // calendar x for a year
  function calendar(g, time, dim = 0) {
    g.fillStyle = '#16232C'; g.fillRect(0, 0, W, H);
    const lp = g.createRadialGradient(300, 200, 50, 300, 200, 1500); lp.addColorStop(0, 'rgba(255,214,150,0.22)'); lp.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = lp; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(200, 420, 1560, 300); g.fillStyle = mix('#E9DEC6', '#16232C', dim); g.fillRect(190, 410, 1560, 300);
    for (let y = 2029; y <= 2034; y++) { g.fillStyle = 'rgba(30,42,51,0.5)'; g.fillRect(YX(y) - 2, 410, 4, 300); }
  }
  SW.SCENES.s12_falls = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { place: T(81), fall: T(82), what: T(83), fresh: T(84), bar: T(85), three: T(86), ls: T(87) };
    tx.add('HYPOTHETICAL', { right: '120px', top: '96px', font: '800 46px var(--font-text)', color: P.amber, letterSpacing: '0.1em', border: '4px solid ' + P.amber, padding: '6px 18px' }, 0.2);
    [2029, 2030, 2031, 2032, 2033, 2034].forEach((y) => tx.add(String(y), { left: YX(y) - 60 + 'px', top: '730px', width: '120px', textAlign: 'center', font: '600 44px var(--font-data)', color: P.cream }, 0.4));
    tx.add('STATE GOVERNMENT ELECTED', { left: '120px', top: '220px', ...DARK }, K.place, K.fall - 0.1);
    tx.add('LOSES ITS MAJORITY', { left: '120px', top: '220px', ...DARK, color: '#E5826B' }, K.fall, K.fresh - 0.1);
    tx.add('FRESH ELECTION: ONLY FOR THE REST OF THE TERM', { left: '120px', top: '220px', ...DARK }, K.fresh, K.ls - 0.1);
    tx.add('REMAINING TERM ≈ 3 YEARS', { left: YX(2031) + 'px', top: '330px', ...DARK, font: '700 56px var(--font-display)', color: P.amber }, K.three);
    tx.add('SAME RULE FOR THE LOK SABHA', { left: '120px', top: '220px', ...DARK }, K.ls);
    tx.add('Source: PRS Legislative Research; Constitution (129th Amendment) Bill, 2024', SRC(), K.fresh);
    function token(x, y, col, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(6, 6, 46, 14, 0, 0, 7); g.fill();
      g.fillStyle = col; g.fillRect(-34, -96, 68, 96); g.beginPath(); g.ellipse(0, -96, 34, 12, 0, 0, 7); g.fill(); g.restore(); }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      const zoom = ramp(time, K.fall, 0.4, out) * (1 - ramp(time, K.fresh, 1.0)) * 0.08;
      const shake = time > K.fall && time < K.fall + 0.5 ? Math.sin(time * 80) * 10 * (1 - (time - K.fall) / 0.5) : 0;
      g.translate(W / 2, H / 2); g.scale(1 + zoom, 1 + zoom); g.translate(-W / 2 - zoom * (YX(2031) - W / 2) * 4, -H / 2 + shake);
      calendar(g, time);
      // the full term the government was elected for (faint), the token, its fall
      const p = ramp(time, K.place, 0.5, back); if (p > 0) { g.fillStyle = rgba('#4F6A78', 0.35); g.fillRect(YX(2029), 600, (YX(2034) - YX(2029)) * ramp(time, K.place, 1.2), 40);
        token(YX(2029) + 40, 600, '#4F6A78', ramp(time, K.fall, 0.5, out) * 1.45 * (time > K.fall ? 1 : 0)); }
      if (time > K.fall) { g.fillStyle = rgba('#4F6A78', 0.9); g.fillRect(YX(2029), 600, YX(2031) - YX(2029), 40); }
      const f = ramp(time, K.fresh, 0.5, back); if (f > 0) token(YX(2031) + 40, lerp(300, 600, clamp(f)), P.ochre, 0);
      const b = ramp(time, K.bar, 1.6); if (b > 0) { g.fillStyle = P.ochre; g.fillRect(YX(2031), 650, (YX(2034) - YX(2031)) * b, 40); }
      const l = ramp(time, K.ls, 1.0); if (l > 0) { g.fillStyle = rgba('#8FB3C9', 0.9); g.fillRect(YX(2029), 470, (YX(2034) - YX(2029)) * l, 30); }
      g.setTransform(1, 0, 0, 1, 0, 0); finish(g, time); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  SW.SCENES.s13_deferral = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { lift: T(89), bill: T(90), prs: T(91), limit: T(92), art: T(93), empty: T(94) };
    tx.add('WHAT THE BILL SAYS', { left: '150px', top: '150px', font: '700 52px var(--font-display)', color: '#3A2A08' }, K.bill);
    ['1. Election Commission recommends', '2. President orders a later date', '3. Term still ends with the Lok Sabha'].forEach((s, i) => tx.add(s, { left: '150px', top: 250 + i * 130 + 'px', font: '600 44px var(--font-text)', color: '#2A2008', whiteSpace: 'normal', width: '700px', lineHeight: '1.2' }, K.bill + 0.5 + i * 0.5));
    tx.add('QUESTIONS RAISED BY PRS', { left: '1010px', top: '150px', font: '700 52px var(--font-display)', color: P.cream }, K.prs);
    tx.add('NO TIME LIMIT SPECIFIED', { left: '1010px', top: '250px', font: '800 52px var(--font-text)', color: P.cream }, K.limit);
    tx.add("Article 356: specific conditions + Parliament's approval. The bill: neither.", { left: '1010px', top: '340px', font: '500 44px var(--font-text)', color: P.cream, whiteSpace: 'normal', width: '760px' }, K.art);
    tx.add('A state could be left without an elected assembly', { left: '1010px', top: '520px', font: '600 44px var(--font-text)', color: '#FFE1D6', whiteSpace: 'normal', width: '760px' }, K.empty);
    tx.add('Source: PRS Legislative Research; Constitution (129th Amendment) Bill, 2024', SRC(), K.bill);
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (time < K.bill) { calendar(g, time);
        const k = ramp(time, K.lift, 1.0, out); g.fillStyle = P.ochre; g.fillRect(YX(2029) + 10 + k * 40, 560 - k * 260, 80, 80);
        g.fillStyle = '#4F6A78'; for (let i = 0; i < 6; i++) g.fillRect(YX(2029) + 120 + i * 30, 580, 22, 60);
        finish(g, time); tx.update(time); return; }
      g.fillStyle = '#16232C'; g.fillRect(0, 0, W, H);
      const push = 1 + ramp(time, K.limit, 8, (x) => x) * 0.03; g.translate(W * 0.7, 280); g.scale(push, push); g.translate(-W * 0.7, -280);
      card(g, 110, 110, 800, 640, '#F2D9A0', ramp(time, K.bill, 0.5, out));
      card(g, 970, 110, 840, 640, '#9C4535', ramp(time, K.prs, 0.5, out));
      // the deferred election: an arrow that keeps extending (no end point)
      const a = ramp(time, K.limit, 0.6); if (a > 0) { const len = 300 + (time - K.limit) * 40; g.strokeStyle = rgba(P.ochre, a); g.lineWidth = 8; g.setLineDash([22, 14]); g.beginPath(); g.moveTo(150, 880); g.lineTo(150 + len, 880); g.stroke(); g.setLineDash([]);
        g.fillStyle = rgba(P.ochre, a); g.fillRect(110, 850, 60, 60); }
      // an empty assembly chamber outline (semicircle of empty seats)
      const e = ramp(time, K.empty, 1.0); if (e > 0) { g.strokeStyle = rgba('#FFE1D6', 0.8 * e); g.lineWidth = 3; for (let r = 0; r < 3; r++) for (let i = 0; i <= 10; i++) { const an = Math.PI + (i / 10) * Math.PI, rr = 90 + r * 36; g.beginPath(); g.arc(1390 + Math.cos(an) * rr, 720 + Math.sin(an) * rr * 0.6, 9, 0, 7); g.stroke(); } }
      g.setTransform(1, 0, 0, 1, 0, 0); finish(g, time); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- s14_power (p96-p104) ---------------------------------------------------------------------------------------
  SW.SCENES.s14_power = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { map: T(99), reminders: T(100), spread: T(102), risks: T(104) };
    tx.add('COULD IT LEAD TO DICTATORSHIP?', TITLE({ left: '120px', top: '96px' }), T(97), K.map - 0.2);
    tx.add('ELECTIONS HELD TOGETHER ≠ DICTATORSHIP', TITLE({ left: '120px', top: '96px', font: '700 56px var(--font-display)' }), K.map);
    tx.add('Sweden · South Africa', { left: '120px', top: '190px', ...DARK, color: '#BFD3E6' }, K.reminders, K.spread);
    ['National campaigns dominate?', 'State issues heard?', 'Delays without limits?'].forEach((s, i) => tx.add(s, { left: '120px', top: 420 + i * 100 + 'px', ...DARK, color: '#F0A28E', font: '600 50px var(--font-text)' }, K.risks + i * 0.4));
    tx.add('Source: PRS Legislative Research; Swedish Election Authority; SAnews', SRC(), K.reminders);
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (time < K.map) {
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#13263A'); sky.addColorStop(0.7, '#5A4A5E'); sky.addColorStop(1, '#C08060'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        parliamentAt(g, time, 1.15 + time * 0.004, H * 0.86 - time * 1.2);
        finish(g, time, 0.5); tx.update(time); return;
      }
      nightBg(g);
      const push = ramp(time, K.map, 10, (x) => x) * 0.04;
      const X = mapXf(1250, H / 2 + 40, 0.92 * (1 + push), 0.82, -0.12);
      const sp = ramp(time, K.spread, 2.5);
      drawIndia(g, X, { lift: 10, fill: () => mix(P.mid2, '#2C5568', sp * 0.7) });
      const I = india();
      if (sp > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const [cx, cy] = X.pt(500, 520); const gl = g.createRadialGradient(cx, cy, 20, cx, cy, 200 + sp * 520); gl.addColorStop(0, `rgba(91,143,201,${0.3 * sp})`); gl.addColorStop(1, 'rgba(91,143,201,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); g.restore(); }
      for (const n of Object.keys(I.states)) { if (['Lakshadweep', 'Andaman and Nicobar', 'Chandigarh', 'Puducherry', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa'].includes(n)) continue;
        const [x, y] = X.pt(...I.states[n].c); const a = ramp(time, K.map + 0.3, 1.2) * (0.9 - sp * 0.25);   // state lights dip but never go out
        const gl = g.createRadialGradient(x, y, 0, x, y, 30); gl.addColorStop(0, rgba('#FFD58A', a)); gl.addColorStop(1, 'rgba(255,213,138,0)'); g.fillStyle = gl; g.fillRect(x - 30, y - 30, 60, 60); }
      finish(g, time); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- s15_pillars (p105-p108) --------------------------------------------------------------------------------------
  SW.SCENES.s15_pillars = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { sand: T(105), rise: T(106), lit: T(108) };
    const NAMES = ['POLITICAL COMPETITION', 'FEDERAL AUTONOMY', 'INDEPENDENT INSTITUTIONS'];
    NAMES.forEach((s, i) => tx.add(s, { left: 210 + i * 540 + 'px', top: '860px', width: '480px', textAlign: 'center', whiteSpace: 'normal', ...DARK, font: '700 46px var(--font-text)' }, K.rise + 0.8 + i * 0.6));
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); nightBg(g);
      const hz = g.createLinearGradient(0, 600, 0, H); hz.addColorStop(0, 'rgba(232,223,204,0.08)'); hz.addColorStop(1, 'rgba(232,223,204,0)'); g.fillStyle = hz; g.fillRect(0, 600, W, 480);
      // the calendar dissolves into sand
      const s = ramp(time, K.sand, 1.6); if (s < 1) { const q = SW.rng(SW.seed('sand')); g.globalAlpha = 1 - s; g.fillStyle = '#E9DEC6'; g.fillRect(560, 300, 800, 300 * (1 - s));
        for (let i = 0; i < 600 * s; i++) { g.fillRect(560 + q() * 800, 300 + q() * 300 + s * 300 * q(), 3, 3); } g.globalAlpha = 1; }
      const lit = ramp(time, K.lit, 1.2);
      NAMES.forEach((_, i) => { const k = ramp(time, K.rise + i * 0.6, 1.0, back); if (k <= 0) return; const x = 450 + i * 540, h = 520 * clamp(k, 0, 1.1);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 20, 820, 140, 26, 0, 0, 7); g.fill();
        const pg = g.createLinearGradient(x - 90, 0, x + 90, 0); pg.addColorStop(0, mix('#CFC3AA', '#FFF4DC', lit * 0.5)); pg.addColorStop(1, '#6E6658'); g.fillStyle = pg; g.fillRect(x - 80, 820 - h, 160, h);
        g.fillStyle = 'rgba(0,0,0,0.12)'; for (let f = 0; f < 4; f++) g.fillRect(x - 64 + f * 40, 820 - h + 30, 10, h - 60);
        g.fillStyle = '#E2D7BF'; g.fillRect(x - 110, 820 - h - 30, 220, 34); g.fillRect(x - 110, 800, 220, 26); });
      dust(g, time, 'pillars', 50, [0, 100, W, 700], '#FFF2D0');
      finish(g, time); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- s16_balance (p109-p130) ---------------------------------------------------------------------------------------
  SW.SCENES.s16_balance = function (tl, ctx, layer, t) {
    const { T, END, g, tx } = setup(layer, t);
    const K = { ben: T(110), risk: T(114), out: T(119), india: T(123), ballot: T(127), words: T(127) + 1.5 };
    tx.add('POSSIBLE BENEFITS', { left: '150px', top: '120px', ...DARK, font: '700 52px var(--font-display)', color: '#A9D0A8' }, K.ben, K.out);
    tx.add('POSSIBLE RISKS', { left: '1050px', top: '120px', ...DARK, font: '700 52px var(--font-display)', color: '#F0A28E' }, K.risk, K.out);
    [['Fewer repeated arrangements', T(111)], ['Better planning of staff', T(112)], ['Fewer periods under election rules', T(113)]].forEach(([s, a], i) => tx.add(s, { left: '150px', top: 640 + i * 80 + 'px', ...DARK, font: '600 44px var(--font-text)' }, a, K.out));
    [['National campaigns weigh more', T(115)], ['Regional choices less heard', T(116)], ['Shorter terms after a fall', T(117)], ['Safeguards for delays', T(118)]].forEach(([s, a], i) => tx.add(s, { left: '1050px', top: 640 + i * 80 + 'px', ...DARK, font: '600 44px var(--font-text)' }, a, K.out));
    tx.add('EFFICIENCY MATTERS.<br>REPRESENTATION MATTERS.<br>ACCOUNTABILITY MATTERS.', { left: '50%', marginLeft: '-700px', width: '1400px', textAlign: 'center', top: '560px', font: '700 64px var(--font-display)', color: P.cream, lineHeight: '1.25', textShadow: '0 4px 30px rgba(16,30,39,0.95)' }, K.words);
    // review v1 (10 Dec): the map held ~40 s with nothing changing; the closing lines now land with the voice
    const CL = { left: '50%', marginLeft: '-760px', width: '1520px', textAlign: 'center', top: '150px', font: '700 64px var(--font-display)', color: P.cream, lineHeight: '1.2', textShadow: '0 4px 30px rgba(16,30,39,0.95)' };
    tx.add('JUDGED BY MORE THAN<br>THE MONEY OR TIME IT SAVES', CL, T(121), T(122) - 0.2);
    tx.add('STATES · VOTERS · INSTITUTIONS', { ...CL, color: P.amber }, T(122), T(124) - 0.2);
    tx.add('EVERY LEVEL OF DEMOCRACY<br>KEEPS A REAL VOICE', CL, T(124), T(126) - 0.2);
    tx.add('VOTES THAT HOLD<br>POWER TO ACCOUNT', { ...CL, color: P.ochre }, T(126), K.ballot);
    tx.add('What do you think?', { left: '50%', marginLeft: '-400px', width: '800px', textAlign: 'center', top: '160px', font: '600 56px var(--font-text)', color: P.ochre }, T(130));
    function cal(x, y, shared, a) { g.save(); g.globalAlpha = a; g.fillStyle = '#E9DEC6'; g.fillRect(x, y, 700, 380); g.fillStyle = P.terra; g.fillRect(x, y, 700, 50);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { g.fillStyle = 'rgba(30,30,30,0.25)'; g.fillRect(x + 30 + c * 66, y + 80 + r * 72, 40, 40); }
      g.strokeStyle = P.terra; g.lineWidth = 5; const marks = shared ? [[4, 2]] : [[1, 0], [6, 1], [3, 2], [8, 3], [5, 3]];
      for (const [c, r] of marks) { g.beginPath(); g.arc(x + 50 + c * 66, y + 100 + r * 72, 28, 0, 7); g.stroke(); } g.restore(); }
    function frame(time) {
      g.setTransform(1, 0, 0, 1, 0, 0); nightBg(g);
      const fade = 1 - ramp(time, K.out, 2.0);
      if (fade > 0) { g.fillStyle = 'rgba(232,223,204,0.25)'; g.fillRect(W / 2 - 2, 120, 4, 860); cal(150, 220, false, fade); cal(1050, 220, true, fade); }
      const ia = ramp(time, K.out + 1.0, 2.5) * (1 - ramp(time, K.ballot, 1.5));
      if (ia > 0) { g.globalAlpha = ia; const s = 0.9 - ramp(time, K.out + 1, 14, (x) => x) * 0.15; drawIndia(g, mapXf(W / 2, H / 2 + 30, s, 0.86, -0.1), { lift: 10, fill: () => '#2C4A58' });
        const I = india(), X = mapXf(W / 2, H / 2 + 30, s, 0.86, -0.1), la = ramp(time, T(122), 4) * 0.42 + 0.12 * Math.sin(time * 1.3) * ramp(time, T(122), 2);
        if (la > 0) { g.globalCompositeOperation = 'lighter'; for (const n of Object.keys(I.states)) { const [x, y] = X.pt(...I.states[n].c); const gl = g.createRadialGradient(x, y, 0, x, y, 46); gl.addColorStop(0, rgba('#FFD58A', la)); gl.addColorStop(1, 'rgba(255,213,138,0)'); g.fillStyle = gl; g.fillRect(x - 46, y - 46, 92, 92); } g.globalCompositeOperation = 'source-over'; }
        const dawn = g.createLinearGradient(W, 0, 0, 0); dawn.addColorStop(0, 'rgba(255,190,130,0.25)'); dawn.addColorStop(1, 'rgba(255,190,130,0)'); g.fillStyle = dawn; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      const ba = ramp(time, K.ballot, 1.5); if (ba > 0) { g.globalAlpha = ba; const s = 1 + (time - K.ballot) * 0.006; g.save(); g.translate(W / 2, H / 2 + 40); g.scale(s, s);
        g.fillStyle = '#F4ECDB'; g.fillRect(-500, -560, 1000, 1200); g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 2;
        for (let i = 0; i < 6; i++) { g.strokeRect(-440, -480 + i * 160, 880, 130); g.beginPath(); g.arc(330, -415 + i * 160, 36, 0, 7); g.stroke(); }
        g.restore(); g.fillStyle = 'rgba(16,30,39,0.55)'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      finish(g, time); tx.update(time);
    }
    run(tl, t, END, frame);
  };

  // ---- key points: a read-along line for narration that had no text on screen (wording from script v1) ----
  // [first paragraph, last paragraph (exclusive end at its start; 0 = scene end), text, top px]
  const KEYS = {
    s01_ballot: [[1, 2, 'A BIG CHANGE TO HOW INDIA IS REPRESENTED'], [2, 3, 'A NEW ELECTION MAP HAS PASSED BOTH HOUSES OF PARLIAMENT'], [3, 4, 'ANOTHER IDEA IS WAITING']],
    s02_calendar: [[5, 7, 'PARLIAMENT AND EVERY STATE ASSEMBLY, ELECTED TOGETHER'], [7, 8, 'A SIMPLE CHANGE OF DATES?'], [8, 9, 'OR A CHANGE IN WHO HOLDS POWER?'],
      [9, 10, 'STRONGER NATIONAL POLITICS?'], [10, 11, 'QUIETER REGIONAL VOICES?'], [11, 12, 'NEW PROBLEMS FOR DEMOCRACY?']],
    s03_bills: [[14, 15, '3 BILLS: CONSTITUTION · DELIMITATION · UNION TERRITORIES'], [15, 16, 'DELIMITATION = REDRAWING THE CONSTITUENCY MAP']],
    s05_history: [[29, 31, 'NOT A NEW IDEA']],
    s06_control_room: [[40, 41, "THE GOVERNMENT'S CASE: A PRACTICAL PROBLEM"], [41, 42, 'ELECTIONS NEED HUGE ARRANGEMENTS']],
    s08_voter: [[57, 0, 'SAME DAY: NATIONAL CAMPAIGNS MAY WEIGH ON BOTH CHOICES', 180]],
    s10_sweden: [[67, 68, 'TWO DEMOCRACIES THAT VOTE TOGETHER']],
    s12_falls: [[79, 81, 'WHAT IF A STATE GOVERNMENT FALLS EARLY?']],
    s13_deferral: [[88, 90, "WHAT IF ONE STATE CAN'T VOTE WITH THE REST?"]],
    s15_pillars: [[105, 107, 'DICTATORSHIP IS NOT DEFINED BY AN ELECTION DATE', 120], [107, 0, 'THE TEST: DOES IT PROTECT THE INSTITUTIONS?', 120]],
    s16_balance: [[109, 110, 'IS ONE NATION, ONE ELECTION A GOOD IDEA?', 900]],
  };
  for (const [id, keys] of Object.entries(KEYS)) {
    const scene = SW.SCENES[id]; must(scene, 'no scene ' + id);
    SW.SCENES[id] = function (tl, ctx, layer, t) {
      scene(tl, ctx, layer, t);
      const T = (n) => t.p(n) - t.start, END = t.end - t.start + 1.2, kt = texts(layer);
      for (const [a, b, s, top = 880] of keys) kt.add(`<span style="background:rgba(16,30,39,0.82);padding:10px 28px;border-radius:6px">${s}</span>`,
        { left: '160px', top: top + 'px', width: '1600px', textAlign: 'center', font: '700 52px var(--font-text)', color: P.cream },
        T(a) + 0.1, b ? T(b) - 0.2 : 1e9);
      run(tl, t, END, (time) => kt.update(time));
    };
  }
})();
