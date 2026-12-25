/* ---------------- garage: 4 original bikes, pure Canvas 2D ----------------
   Local space: origin = center of mass, x right, y down.
   drawBikeLocal(ctx, id, {compR, compF, rotR, rotF, speed, time}) is called after
   ctx.translate(bike.x, bike.y); ctx.rotate(bike.a).
   Everything below is wrapped in one IIFE so the small drawing helpers can never
   clash with names used by the rest of the game.
--------------------------------------------------------------- */
const BIKE_ART = (function () {
  const BIKE_STYLES = {
    enduro:  { name: 'Enduro Falcon', tagline: 'Rally-bred snow runner', body: '#ffc21a', jacket: '#18b9b4', trim: '#127c80', tire: 19, lugs: 16, width: 7,  seat: -13, bar: [22, -27], pipeY: -4 },
    sport:   { name: 'Street Viper',  tagline: 'Low, fast and razor sharp', body: '#e5263a', trim: '#f4f4f4', tire: 19, lugs: 0,  width: 6,  seat: -10, bar: [24, -17], pipeY: 8 },
    chopper: { name: 'Road King',     tagline: 'Long fork, laid-back cruiser', body: '#5b2a86', trim: '#f2b134', tire: 19, lugs: 0,  width: 9,  seat: -3,  bar: [18, -36], pipeY: 9 },
    monster: { name: 'Mud Beast',     tagline: 'Big tires, roll-cage attitude', body: '#3f8f2f', trim: '#ff6a13', tire: 23, lugs: 12, width: 11, seat: -18, bar: [20, -33], pipeY: -12 }
  };
  const ORDER = (typeof BIKE_IDS !== 'undefined' && BIKE_IDS.length) ? BIKE_IDS.slice() : ['enduro', 'sport', 'chopper', 'monster'];
  let current = 'enduro';

  function line(ctx, pts, color, w) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }
  function shape(ctx, pts, fill) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = '#1b1f27'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function dot(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  }
  function grad(ctx, x0, y0, x1, y1, ...colors) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  }
  function shade(hex, f) { // f<0 darker, f>0 lighter
    const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, k = Math.abs(f);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (t - v) * k));
    return 'rgb(' + c.join(',') + ')';
  }
  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function ring(ctx, r, color, w) {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }

  function wheel(ctx, x, y, rot, s) {
    const r = s.tire, rim = r - s.width;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    dot(ctx, 0, 0, r, '#141519');
    for (let i = 0; i < s.lugs; i++) {
      ctx.save(); ctx.rotate(i * Math.PI * 2 / s.lugs);
      ctx.fillStyle = '#141519'; ctx.fillRect(r - 1, -1.6, 3.5, 3.2); ctx.restore();
    }
    ring(ctx, r - 2.2, '#33363d', 0.8);
    ring(ctx, rim + 1.5, '#2a2c33', 0.8);
    ring(ctx, rim - 0.5, grad(ctx, -rim, -rim, rim, rim, '#f4f7fa', '#59616d', '#cfd6de'), 2.2);
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI / 9, b = a + 0.5;
      line(ctx, [Math.cos(b) * 3.5, Math.sin(b) * 3.5, Math.cos(a) * (rim - 1), Math.sin(a) * (rim - 1)], '#aeb7c2', 0.6);
    }
    ring(ctx, rim * 0.55, '#8a929e', 1.8);              // brake disc
    dot(ctx, 0, 0, 4, grad(ctx, -4, -4, 4, 4, '#fff', s.trim, '#333'));
    dot(ctx, 0, 0, 1.4, '#222');
    ctx.restore();
  }

  function engine(ctx) {
    const metal = grad(ctx, -14, -6, 14, 18, '#9aa3ae', '#4a515c', '#1f2329');
    shape(ctx, [-14, -2, 0, -6, 14, -3, 18, 8, 8, 16, -4, 18, -13, 13, -18, 4, -14, -2], metal);
    for (let y = -3; y <= 6; y += 2.2) {
      line(ctx, [-8, y, 10, y - 1], '#c3cad3', 0.8);
      line(ctx, [-8, y + 0.9, 10, y - 0.1], '#22262d', 0.8);
    }
    dot(ctx, 1, 11, 6, grad(ctx, -5, 5, 7, 17, '#eef1f5', '#6b7480'));
    dot(ctx, 1, 11, 2, '#3a404a');
    for (let i = 0; i < 5; i++) dot(ctx, 1 + Math.cos(i * 1.26) * 4.3, 11 + Math.sin(i * 1.26) * 4.3, 0.6, '#2a2e35');
  }

  function exhaust(ctx, s) {
    const y = s.pipeY, pipe = [12, 6, 2, 15, -16, y + 4, -48, y];
    line(ctx, pipe, '#5a4636', 4.5); line(ctx, pipe, '#b79a78', 2);
    line(ctx, [-30, y + 2, -52, y - 1], '#3b414b', 8);
    line(ctx, [-30, y + 1.5, -52, y - 1.5], '#aab3bf', 6);
    line(ctx, [-31, y, -50, y - 3], '#f5f8fb', 1.2);
  }

  function bodywork(ctx, id, s) {
    const g = grad(ctx, 0, -30, 0, 8, shade(s.body, 0.45), s.body, shade(s.body, -0.5));
    if (id === 'enduro') {
      shape(ctx, [-46, -19, -24, -18, -6, -14, 8, -24, 24, -18, 22, -6, 10, 2, -4, -4, -20, -8, -34, -14, -46, -19], g);
      shape(ctx, [24, -14, 42, -22, 62, -9, 44, -15, 29, -7, 26, -10, 24, -14], g); // front fender, on the fork
    } else if (id === 'sport') {
      shape(ctx, [-44, -22, -22, -12, -8, -12, 10, -26, 30, -20, 48, -10, 36, 4, 16, 12, -2, 0, -22, -4, -44, -22], g);
      shape(ctx, [28, -20, 38, -30, 42, -16, 34, -16, 28, -20], '#8fd3ff'); // windscreen
      line(ctx, [-20, -7, 8, -7, 34, -12], s.trim, 3);
    } else if (id === 'chopper') {
      shape(ctx, [-60, 0, -46, -20, -28, -10, -12, 0, 0, -8, 10, -24, 26, -16, 16, -6, 4, -3, -10, 7, -28, -3, -46, -8, -60, 0], g);
      line(ctx, [-20, 0, -6, 3], '#3a2416', 6);
    } else {
      shape(ctx, [-40, -26, -14, -20, -2, -18, 12, -30, 28, -20, 28, -6, 14, 0, -2, -8, -20, -12, -34, -16, -40, -26], g);
      line(ctx, [-30, -14, -8, 3, 22, -4, 28, -20], s.trim, 3);    // roll cage
      shape(ctx, [20, -18, 44, -30, 64, -12, 45, -22, 26, -11, 22, -14, 20, -18], g);
    }
    line(ctx, [-23, s.seat, 0, s.seat + 1], '#17191f', 5.5);
    line(ctx, [-22, s.seat - 1.8, -2, s.seat - 0.8], '#565c68', 0.8);   // seat highlight
  }

  function limb(ctx, pts, color, w) {
    line(ctx, pts, shade(color, -0.55), w + 1.2);
    line(ctx, pts, color, w);
    ctx.save(); ctx.translate(-0.8, -1); line(ctx, pts, shade(color, 0.25), w * 0.3); ctx.restore();
  }

  function rider(ctx, s, t, speed) {
    const hx = -10, hy = s.seat - 4, sx = 1, sy = s.seat - 23, [bx, by] = s.bar;
    const ex = (sx + bx) / 2 - 2, ey = (sy + by) / 2 + 6;
    const jacket = s.jacket || s.body;
    limb(ctx, [hx, hy, 9, s.seat], '#2e384d', 8);
    limb(ctx, [9, s.seat, 3, 9], '#2e384d', 6);
    dot(ctx, 9, s.seat, 3.5, '#161922');                        // knee pad
    shape(ctx, [0, 5, 6, 5, 7, 9, 14, 10, 11, 14, 4, 13, -1, 13, -1, 9, 0, 5], '#1d1f26'); // boot
    limb(ctx, [hx, hy, -5, s.seat - 17, sx, sy], s.trim, 11);
    limb(ctx, [sx, sy + 1, ex, ey], s.trim, 6.5);
    limb(ctx, [ex, ey, bx, by], s.trim, 5);
    dot(ctx, bx, by, 3, '#14161c');
    const wave = Math.sin(t * 12) * 2, len = 7 + Math.min(Math.abs(speed) / 30, 12);
    line(ctx, [sx, sy - 3, sx - len / 2, sy - 4 + wave, sx - len, sy - 2 - wave], '#d63a45', 2.5);
    const cx = sx + 3, cy = sy - 10;
    shape(ctx, [cx - 8, cy + 2, cx - 10, cy - 10, cx + 2, cy - 9, cx + 9, cy - 7, cx + 9, cy - 1, cx + 14, cy + 5, cx + 8, cy + 7, cx - 5, cy + 9, cx - 8, cy + 2],
      grad(ctx, cx - 6, cy - 9, cx + 6, cy + 9, shade(jacket, 0.6), jacket, shade(jacket, -0.55)));
    shape(ctx, [cx, cy - 3, cx + 6, cy - 5, cx + 9, cy - 1, cx + 9, cy + 3, cx + 1, cy + 2, cx - 1, cy, cx, cy - 3],
      grad(ctx, cx, cy - 4, cx + 9, cy + 3, '#d9f2ff', '#2b5f86', '#0d1b2a'));      // visor
    line(ctx, [cx + 3, cy - 8, cx + 13, cy - 7], shade(jacket, -0.3), 2);           // peak
  }

  function drawBikeLocal(ctx, id, st = {}) {
    const s = BIKE_STYLES[id] || BIKE_STYLES.enduro;
    const { compR = 0, compF = 0, rotR = 0, rotF = 0, speed = 0, time = 0 } = st;
    const rearY = 8 + 22 - compR, frontY = 8 + 22 - compF;
    const frontX = id === 'chopper' ? 58 : 47;   // long fork look; wheel stays at the same ground height as physics
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (st.grounded !== false) {                 // optional built-in shadow (the scene draws its own)
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(3, 30 + s.tire, 68, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    wheel(ctx, -45, rearY, rotR, s);
    wheel(ctx, frontX, frontY, rotF, s);
    line(ctx, [-45, rearY, -6, 5], '#8d97a5', 5);                 // swingarm
    const mx = (s.bar[0] + frontX) / 2, my = (s.bar[1] + frontY) / 2;
    line(ctx, [mx, my, frontX, frontY], '#59616d', 4.5);           // chrome slider
    line(ctx, [mx, my, frontX, frontY], '#e8edf2', 2);
    line(ctx, [s.bar[0], s.bar[1], mx, my], '#8a6a1f', 6);          // gold fork tube
    line(ctx, [s.bar[0], s.bar[1], mx, my], '#e3bd55', 3);
    line(ctx, [-18, -6, -34, rearY - 12], '#c9a227', 3);            // rear shock
    exhaust(ctx, s);
    engine(ctx);
    bodywork(ctx, id, s);
    line(ctx, [s.bar[0] - 4, s.bar[1], s.bar[0] + 4, s.bar[1] - 2], '#111', 4);
    dot(ctx, s.bar[0] + 9, s.bar[1] + 9, 4, '#fff3b0');           // headlight
    rider(ctx, s, time, speed);
    ctx.restore();
  }

  /* static / animated cabinet preview for the garage cards */
  function drawPreview(cv, id, t) {
    if (!cv || !cv.getContext) return;
    const c = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const s = BIKE_STYLES[id] || BIKE_STYLES.enduro;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    const g = c.createRadialGradient(w * 0.5, h * 0.6, 8, w * 0.5, h * 0.6, w * 0.62);
    g.addColorStop(0, rgba(s.body, 0.34));
    g.addColorStop(0.5, 'rgba(24,52,92,.34)');
    g.addColorStop(1, 'rgba(6,16,34,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const gy = h * 0.86;
    c.fillStyle = 'rgba(210,234,255,.13)';
    c.beginPath(); c.ellipse(w * 0.5, gy, w * 0.4, h * 0.05, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(6,18,40,.5)';
    c.beginPath(); c.ellipse(w * 0.5, gy + 2, w * 0.26, h * 0.03, 0, 0, Math.PI * 2); c.fill();
    const sc = Math.min(w / 190, h / 140);
    const rot = (t || 0) * 2.6;
    c.save();
    c.translate(w * 0.5, gy - 46 * sc);
    c.scale(sc, sc);
    drawBikeLocal(c, id, { compR: 2.2, compF: 1.4, rotR: rot, rotF: rot + 0.5, speed: 150, time: (t || 0) + 1.3, grounded: false });
    c.restore();
  }

  function setCurrent(id) { current = BIKE_STYLES[id] ? id : 'enduro'; }
  function currentId() { return current; }
  function styleOf(id) { return BIKE_STYLES[id] || BIKE_STYLES.enduro; }
  function info() {
    return ORDER.map((id) => Object.assign({ id }, BIKE_STYLES[id]));
  }

  return { styles: BIKE_STYLES, order: ORDER, drawLocal: drawBikeLocal, drawPreview, setCurrent, currentId, styleOf, info };
})();
