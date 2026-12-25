/* ---------------- world-space scenery, terrain, bridges, hazards ---------------- */
const BULB_COLORS = ['#ffd24a', '#ff8c66', '#6fe9ff', '#ff9bd2', '#9ff28a', '#ffb347', '#b79bff'];
const ROCK_COLORS = ['#42638f', '#365582', '#2c4972', '#243e65', '#1d365b', '#183053'];
const ROCK_ICE = ['#3b6d99', '#33618d'];

function drawGlow(c, x, y, r, color, alpha) {
  if (r <= 0 || alpha <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.35, rgba(color, alpha * 0.42));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

function drawSparkle(c, x, y, r, alpha, color = '#ffffff') {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y);
  c.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r);
  c.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y);
  c.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r);
  c.fill();
  c.restore();
}

/* ---------- pines ---------- */
function drawPine(c, x, baseY, s, seed, decorated, t, tint = 0) {
  const rng = mulberry32(seed);
  c.save();
  c.translate(x, baseY);
  c.fillStyle = 'rgba(4,12,28,.26)';
  c.beginPath(); c.ellipse(0, -2 * s, 44 * s, 8 * s, 0, 0, TAU); c.fill();

  // trunk
  const trunkH = 46 * s, tw = 11 * s;
  const tg = c.createLinearGradient(-tw, 0, tw, 0);
  tg.addColorStop(0, '#352426'); tg.addColorStop(0.45, '#6b473b'); tg.addColorStop(1, '#3a2726');
  roundRectPath(c, -tw / 2, -trunkH, tw, trunkH + 4 * s, 3 * s);
  c.fillStyle = tg; c.fill();
  c.strokeStyle = 'rgba(20,12,14,.32)'; c.lineWidth = 1.3 * s;
  for (let k = 0; k < 3; k++) {
    c.beginPath(); c.moveTo(-tw * 0.34, -trunkH * (0.25 + k * 0.22)); c.lineTo(tw * 0.22, -trunkH * (0.3 + k * 0.22)); c.stroke();
  }

  const bulbs = [];
  let topYt = 0;
  const widths = [120, 98, 76, 54];
  for (let j = 0; j < 4; j++) {
    const w = widths[j] * s * (0.92 + rng() * 0.14);
    const yb = -trunkH + 12 * s - j * 33 * s;
    const yt = yb - (64 - j * 5) * s;
    if (j === 3) topYt = yt;
    // dark foliage tier
    c.beginPath();
    c.moveTo(0, yt);
    c.quadraticCurveTo(w * 0.22, yb - 26 * s, w * 0.5, yb + 5 * s);
    c.quadraticCurveTo(w * 0.25, yb - 1 * s, 0, yb - 9 * s);
    c.quadraticCurveTo(-w * 0.25, yb - 1 * s, -w * 0.5, yb + 5 * s);
    c.quadraticCurveTo(-w * 0.22, yb - 26 * s, 0, yt);
    c.closePath();
    const fg = c.createLinearGradient(0, yt, 0, yb + 6 * s);
    fg.addColorStop(0, tint > 0.5 ? '#1d5c5d' : '#174d52');
    fg.addColorStop(0.55, '#103b43');
    fg.addColorStop(1, '#092732');
    c.fillStyle = fg; c.fill();
    // warm dusk rim on the right
    c.strokeStyle = 'rgba(255,160,120,.2)'; c.lineWidth = 2 * s;
    c.beginPath(); c.moveTo(w * 0.06, yt + 7 * s); c.quadraticCurveTo(w * 0.28, yb - 24 * s, w * 0.47, yb + 3 * s); c.stroke();
    // branch shadows
    c.strokeStyle = 'rgba(4,18,28,.55)'; c.lineWidth = 2.2 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, yb - 7 * s); c.quadraticCurveTo(w * 0.2, yb + 2 * s, w * 0.4, yb + 2 * s); c.stroke();
    c.beginPath(); c.moveTo(0, yb - 7 * s); c.quadraticCurveTo(-w * 0.2, yb + 2 * s, -w * 0.4, yb + 2 * s); c.stroke();
    // snow cap
    c.beginPath();
    c.moveTo(0, yt - 2.5 * s);
    c.quadraticCurveTo(w * 0.17, yb - 30 * s, w * 0.47, yb + 3 * s);
    c.lineTo(w * 0.33, yb - 14 * s);
    c.quadraticCurveTo(w * 0.27, yb - 9 * s, w * 0.2, yb - 15 * s);
    c.quadraticCurveTo(w * 0.12, yb - 8 * s, w * 0.04, yb - 19 * s);
    c.quadraticCurveTo(-w * 0.04, yb - 13 * s, -w * 0.12, yb - 22 * s);
    c.quadraticCurveTo(-w * 0.22, yb - 14 * s, -w * 0.32, yb - 19 * s);
    c.quadraticCurveTo(-w * 0.18, yb - 30 * s, 0, yt - 2.5 * s);
    c.closePath();
    const sg = c.createLinearGradient(0, yt, 0, yb + 4 * s);
    sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.65, '#e8f4ff'); sg.addColorStop(1, '#bcd7ef');
    c.fillStyle = sg; c.fill();
    // snow clumps on the tips
    c.fillStyle = '#eef8ff';
    c.beginPath(); c.ellipse(w * 0.47, yb + 2 * s, 6 * s, 4.2 * s, -0.2, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(-w * 0.47, yb + 2 * s, 5.4 * s, 3.8 * s, 0.2, 0, TAU); c.fill();
    if (decorated) {
      const count = j === 0 ? 3 : j === 1 ? 2 : j === 2 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const side = (k % 2 === 0 ? 1 : -1) * (0.15 + rng() * 0.24);
        bulbs.push({ x: w * side, y: yb - (10 + rng() * 24) * s, r: (2.8 + rng() * 0.8) * s, color: BULB_COLORS[(rng() * BULB_COLORS.length) | 0], ph: rng() * TAU });
      }
    }
  }
  // snowy tip
  c.fillStyle = '#ffffff';
  c.beginPath(); c.ellipse(0, topYt - 1 * s, 6 * s, 7.5 * s, 0, 0, TAU); c.fill();
  if (decorated) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const b of bulbs) {
      const tw = 0.65 + 0.35 * Math.sin(t * 2.3 + b.ph);
      c.globalAlpha = 0.2 * tw; c.fillStyle = b.color;
      c.beginPath(); c.arc(b.x, b.y, b.r * 3.1, 0, TAU); c.fill();
      c.globalAlpha = 0.95 * (0.72 + 0.28 * tw); c.fillStyle = b.color;
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill();
      c.globalAlpha = 0.8; c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(b.x - b.r * 0.25, b.y - b.r * 0.25, b.r * 0.32, 0, TAU); c.fill();
    }
    c.restore();
  }
  c.restore();
}

/* ---------- log cabins ---------- */
function drawCabinWindow(c, x, y, w, h, lit, t, seed) {
  if (lit) {
    c.save(); c.globalCompositeOperation = 'lighter';
    drawGlow(c, x, y, w * 2.6, '#ffb554', 0.24 + 0.03 * Math.sin(t * 2 + seed));
    c.restore();
  }
  c.fillStyle = '#422721';
  roundRectPath(c, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 4); c.fill();
  if (lit) {
    const wg = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    wg.addColorStop(0, '#fff2b0'); wg.addColorStop(0.5, '#ffd066'); wg.addColorStop(1, '#ffab45');
    c.fillStyle = wg;
  } else c.fillStyle = '#203452';
  roundRectPath(c, x - w / 2, y - h / 2, w, h, 2.5); c.fill();
  // mullions
  c.strokeStyle = '#4b2c25'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x, y + h / 2); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke();
  // warm diagonal reflection
  if (lit) {
    c.globalAlpha = 0.35; c.fillStyle = '#fffbe0';
    c.beginPath(); c.moveTo(x - w / 2 + 2, y - h / 2 + 2); c.lineTo(x - w / 2 + w * 0.42, y - h / 2 + 2); c.lineTo(x - w / 2 + 2, y - h / 2 + h * 0.62); c.closePath(); c.fill();
    c.globalAlpha = 1;
  }
  // snow on the sill
  c.fillStyle = '#eef8ff';
  roundRectPath(c, x - w / 2 - 4, y + h / 2 + 1, w + 8, 4.5, 2.2); c.fill();
}

function drawCabin(c, x, baseY, s, seed, flip, t) {
  const rng = mulberry32(seed);
  c.save();
  c.translate(x, baseY);
  c.scale(flip ? -s : s, s);

  // warm halo behind the cabin
  c.save(); c.globalCompositeOperation = 'lighter';
  drawGlow(c, 6, -56, 150, '#ff9f4a', 0.2 + 0.025 * Math.sin(t * 1.7 + seed));
  c.restore();

  // snow drift foundation
  c.fillStyle = '#e9f5ff';
  c.beginPath(); c.ellipse(0, -2, 88, 13, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(150,188,222,.55)';
  c.beginPath(); c.ellipse(8, 4, 78, 8, 0, 0, TAU); c.fill();

  // chimney + smoke
  const smokeT = t * 0.28 + (seed % 10);
  for (let k = 0; k < 4; k++) {
    const ph = (smokeT + k * 0.25) % 1;
    c.globalAlpha = (1 - ph) * 0.26;
    c.fillStyle = '#d9e8f6';
    c.beginPath(); c.arc(31 + ph * 26 + Math.sin(ph * 7 + k) * 7, -166 - ph * 68, 8 + ph * 14, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = '#6f4a40';
  roundRectPath(c, 26, -170, 20, 52, 3); c.fill();
  c.fillStyle = '#553730';
  roundRectPath(c, 23, -175, 26, 9, 3); c.fill();
  c.fillStyle = '#f3fbff';
  roundRectPath(c, 21, -181, 30, 8, 4); c.fill();

  // log walls
  c.fillStyle = '#3f2825';
  roundRectPath(c, -65, -76, 130, 76, 5); c.fill();
  for (let r = 0; r < 6; r++) {
    const ly = -72 + r * 11.5;
    const lg = c.createLinearGradient(0, ly, 0, ly + 11);
    lg.addColorStop(0, r % 2 ? '#8f5a41' : '#845139');
    lg.addColorStop(1, r % 2 ? '#744532' : '#6c3f2e');
    c.fillStyle = lg;
    roundRectPath(c, -66 + (r % 2 ? 1.5 : -1.5), ly, 130, 10.5, 5); c.fill();
    c.fillStyle = 'rgba(255,220,180,.14)';
    roundRectPath(c, -60, ly + 1.5, 116, 2.2, 1.1); c.fill();
    // cut log ends
    c.fillStyle = '#c08a60';
    c.beginPath(); c.arc(-65, ly + 5.3, 5.2, 0, TAU); c.fill();
    c.beginPath(); c.arc(65, ly + 5.3, 5.2, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(90,55,38,.7)'; c.lineWidth = 1.4;
    c.beginPath(); c.arc(-65, ly + 5.3, 2.5, 0, TAU); c.stroke();
    c.beginPath(); c.arc(65, ly + 5.3, 2.5, 0, TAU); c.stroke();
  }

  // door
  c.fillStyle = '#d0a072';
  roundRectPath(c, -33, -57, 30, 56, 7); c.fill();
  c.fillStyle = '#5a352c';
  roundRectPath(c, -30, -54, 24, 53, 5); c.fill();
  c.strokeStyle = 'rgba(30,18,16,.35)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-24, -52); c.lineTo(-24, -3); c.moveTo(-18, -52); c.lineTo(-18, -3); c.moveTo(-12, -52); c.lineTo(-12, -3); c.stroke();
  c.fillStyle = '#ffd66b'; c.beginPath(); c.arc(-11, -27, 2.1, 0, TAU); c.fill();
  c.fillStyle = '#f5fbff'; c.beginPath(); c.ellipse(-18, -55, 17, 4, 0, 0, TAU); c.fill();

  // windows
  drawCabinWindow(c, 28, -49, 32, 27, true, t, seed);
  drawCabinWindow(c, -51, -50, 16, 22, rng() > 0.35, t, seed + 3);

  // roof fascia
  c.strokeStyle = '#4e302b'; c.lineWidth = 13; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-86, -68); c.quadraticCurveTo(-42, -100, 0, -130); c.quadraticCurveTo(42, -100, 86, -68); c.stroke();
  // snow roof
  c.strokeStyle = '#a9c8e2'; c.lineWidth = 23;
  c.beginPath(); c.moveTo(-86, -75); c.quadraticCurveTo(-42, -108, 0, -138); c.quadraticCurveTo(42, -108, 86, -75); c.stroke();
  c.strokeStyle = '#f4fbff'; c.lineWidth = 18;
  c.beginPath(); c.moveTo(-86, -77); c.quadraticCurveTo(-42, -110, 0, -140); c.quadraticCurveTo(42, -110, 86, -77); c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.globalAlpha = 0.75;
  c.beginPath(); c.moveTo(-72, -88); c.quadraticCurveTo(-38, -112, 0, -139); c.quadraticCurveTo(38, -112, 72, -88); c.stroke();
  c.globalAlpha = 1;
  // snow lumps on the eaves & ridge
  c.fillStyle = '#f4fbff';
  for (const e of [[-86, -72, 12, 8], [86, -72, 12, 8], [0, -137, 13, 10], [-48, -104, 11, 7], [48, -104, 11, 7]]) {
    c.beginPath(); c.ellipse(e[0], e[1], e[2], e[3], 0, 0, TAU); c.fill();
  }
  // icicles under the eaves
  c.fillStyle = 'rgba(190,232,255,.92)';
  for (const ic of [[-78, 9], [-66, 15], [-52, 8], [54, 10], [68, 16], [79, 8]]) {
    const ix = ic[0], iy = -64, il = ic[1];
    c.beginPath(); c.moveTo(ix - 2.6, iy); c.lineTo(ix + 2.6, iy); c.lineTo(ix, iy + il); c.closePath(); c.fill();
  }
  // little lantern by the door
  drawGlow(c, 7, -46, 26, '#ffc25c', 0.32);
  c.fillStyle = '#2f2321'; c.fillRect(6, -58, 1.6, 6);
  c.fillStyle = '#ffd468'; roundRectPath(c, 2.8, -53, 8, 11, 3); c.fill();
  c.fillStyle = 'rgba(255,250,220,.85)'; roundRectPath(c, 4.6, -51, 4.4, 7, 2); c.fill();
  c.restore();
}

/* ---------- lantern posts ---------- */
function drawLantern(c, x, y, s, t, seed, glow = '#ffb44d') {
  const p = 0.88 + 0.12 * Math.sin(t * 3.1 + seed);
  c.save();
  c.globalCompositeOperation = 'lighter';
  drawGlow(c, x, y + 2 * s, 78 * s, glow, 0.32 * p);
  c.restore();
  c.strokeStyle = '#382a27'; c.lineWidth = 2.2 * s; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y - 15 * s, 5.5 * s, Math.PI, 0); c.stroke();
  c.fillStyle = '#3a2925';
  roundRectPath(c, x - 8.5 * s, y - 12 * s, 17 * s, 5.5 * s, 2.2 * s); c.fill();
  const lg = c.createLinearGradient(x - 7 * s, y, x + 7 * s, y);
  lg.addColorStop(0, '#ffb43f'); lg.addColorStop(0.5, '#ffe47c'); lg.addColorStop(1, '#ff9f30');
  c.fillStyle = lg;
  roundRectPath(c, x - 7.5 * s, y - 7 * s, 15 * s, 19 * s, 5.5 * s); c.fill();
  c.fillStyle = 'rgba(255,250,215,.88)';
  roundRectPath(c, x - 3.6 * s, y - 4 * s, 7.2 * s, 13 * s, 3.2 * s); c.fill();
  c.strokeStyle = 'rgba(74,44,26,.72)'; c.lineWidth = 1.4 * s;
  c.beginPath(); c.moveTo(x - 7.5 * s, y + 1.5 * s); c.lineTo(x + 7.5 * s, y + 1.5 * s); c.moveTo(x, y - 7 * s); c.lineTo(x, y + 12 * s); c.stroke();
  c.fillStyle = '#3a2925';
  roundRectPath(c, x - 8 * s, y + 10.5 * s, 16 * s, 4.5 * s, 2 * s); c.fill();
  c.fillStyle = '#c8413b';
  c.beginPath(); c.moveTo(x - 2.2 * s, y + 15 * s); c.lineTo(x + 2.2 * s, y + 15 * s); c.lineTo(x + 1 * s, y + 22 * s); c.lineTo(x - 1 * s, y + 22 * s); c.closePath(); c.fill();
}

function drawLanternPost(c, x, baseY, s, seed, t) {
  const rng = mulberry32(seed);
  const side = rng() > 0.5 ? 1 : -1;
  c.save();
  c.translate(x, baseY);
  const h = (96 + rng() * 10) * s;
  c.fillStyle = 'rgba(4,12,28,.24)';
  c.beginPath(); c.ellipse(0, -2, 16 * s, 5 * s, 0, 0, TAU); c.fill();
  // wooden post
  const pg = c.createLinearGradient(-5 * s, 0, 5 * s, 0);
  pg.addColorStop(0, '#3c2927'); pg.addColorStop(0.45, '#765042'); pg.addColorStop(1, '#3c2927');
  c.fillStyle = pg;
  roundRectPath(c, -5 * s, -h, 10 * s, h + 4, 3 * s); c.fill();
  // crooked arm
  c.strokeStyle = '#4e342e'; c.lineWidth = 6.5 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -h + 12 * s); c.quadraticCurveTo(side * 10 * s, -h - 4 * s, side * 24 * s, -h + 2 * s); c.stroke();
  c.strokeStyle = '#7a5646'; c.lineWidth = 2.2 * s;
  c.beginPath(); c.moveTo(0, -h + 10 * s); c.quadraticCurveTo(side * 10 * s, -h - 6 * s, side * 24 * s, -h); c.stroke();
  // snow on top of post and arm
  c.fillStyle = '#f2faff';
  c.beginPath(); c.ellipse(0, -h + 1, 8 * s, 4.5 * s, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(side * 21 * s, -h - 1 * s, 8 * s, 3.2 * s, 0, 0, TAU); c.fill();
  // hanging lantern
  const lx = side * 24 * s, ly = -h + 23 * s;
  c.strokeStyle = '#32241f'; c.lineWidth = 1.8 * s;
  c.beginPath(); c.moveTo(lx, -h + 2 * s); c.lineTo(lx, ly - 15 * s); c.stroke();
  drawLantern(c, lx, ly, 0.86 * s, t, seed);
  c.restore();
}

/* ---------- flags at ramp lips & landing edges ---------- */
function drawTrackFlag(c, x, y, kind, t, idx) {
  c.save();
  c.translate(x, y + 2);
  const col = kind === 'ramp' ? '#ff7b45' : '#25cdbd';
  const col2 = kind === 'ramp' ? '#ffd23f' : '#9ff6ec';
  c.strokeStyle = '#e8edf5'; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -46); c.stroke();
  const wav = Math.sin(t * 5.5 + idx * 1.7) * 3.5;
  c.beginPath();
  c.moveTo(0, -46);
  c.quadraticCurveTo(11, -47 + wav, 22, -40 + wav * 0.6);
  c.lineTo(0, -32);
  c.closePath();
  c.fillStyle = col; c.fill();
  c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(7, -44 + wav * 0.5, 10, -41 + wav * 0.4); c.lineTo(0, -38); c.closePath();
  c.fillStyle = col2; c.fill();
  c.fillStyle = '#e6eef8'; c.beginPath(); c.arc(0, -46, 3, 0, TAU); c.fill();
  c.restore();
}

/* ---------- gates, checkpoints, finish ---------- */
function drawCheckpointPole(c, cp, t, passed) {
  const gy = cp.groundY, x = cp.x;
  c.save();
  c.translate(x, gy + 4);
  // ground snow mound
  c.fillStyle = '#eef8ff'; c.beginPath(); c.ellipse(0, -3, 15, 5, 0, 0, TAU); c.fill();
  // pole
  const pg = c.createLinearGradient(-5, 0, 5, 0);
  pg.addColorStop(0, '#3c2a28'); pg.addColorStop(0.45, '#795448'); pg.addColorStop(1, '#3c2a28');
  roundRectPath(c, -5, -154, 10, 158, 3); c.fillStyle = pg; c.fill();
  // crossarm
  roundRectPath(c, -5, -146, 42, 7, 3); c.fillStyle = '#5e3d33'; c.fill();
  c.fillStyle = '#eef8ff'; c.beginPath(); c.ellipse(0, -154, 8, 4, 0, 0, TAU); c.fill();
  // waving pennant
  const wav = Math.sin(t * 5 + cp.num) * 5;
  const fg = c.createLinearGradient(0, -154, 46, -118);
  if (passed) { fg.addColorStop(0, '#7ef4e8'); fg.addColorStop(1, '#10a7a8'); }
  else { fg.addColorStop(0, '#49627f'); fg.addColorStop(1, '#2c405e'); }
  c.beginPath();
  c.moveTo(4, -150);
  c.quadraticCurveTo(26, -154 + wav, 48, -140 + wav * 0.7);
  c.quadraticCurveTo(29, -132 + wav * 0.3, 4, -124);
  c.closePath();
  c.fillStyle = fg; c.fill();
  c.strokeStyle = passed ? 'rgba(255,255,255,.65)' : 'rgba(255,255,255,.22)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(7, -144); c.quadraticCurveTo(24, -146 + wav, 39, -138 + wav * 0.6); c.stroke();
  // badge
  c.fillStyle = passed ? '#ffd23f' : 'rgba(8,22,44,.75)';
  c.beginPath(); c.arc(4, -116, 10, 0, TAU); c.fill();
  c.fillStyle = passed ? '#2a2004' : '#d8e8f8';
  c.font = '900 11px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(cp.num), 4, -115.5);
  // small hanging lanterns
  c.strokeStyle = '#33241f'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(34, -140); c.lineTo(34, -132); c.stroke();
  drawLantern(c, 34, -122, 0.55, t, cp.num * 3.1, passed ? '#6ff5e5' : '#ffb44d');
  c.restore();
}

function drawStartFinishGate(c, x, groundY, type, t) {
  const isFinish = type === 'finish';
  const side = isFinish ? 50 : 44;
  const h = isFinish ? 172 : 152;
  const topY = groundY - h;
  c.save();
  // posts
  for (const sx of [-side, side]) {
    const px = x + sx;
    c.fillStyle = 'rgba(4,12,28,.22)';
    c.beginPath(); c.ellipse(px, groundY + 3, 17, 5.5, 0, 0, TAU); c.fill();
    const pg = c.createLinearGradient(px - 7, 0, px + 7, 0);
    pg.addColorStop(0, '#382726'); pg.addColorStop(0.45, '#7b5547'); pg.addColorStop(1, '#382726');
    roundRectPath(c, px - 7, topY, 14, h + 12, 4); c.fillStyle = pg; c.fill();
    // snow on top
    c.fillStyle = '#f3faff'; c.beginPath(); c.ellipse(px, topY, 11, 5.5, 0, 0, TAU); c.fill();
    // base snow drift
    c.beginPath(); c.ellipse(px, groundY - 2, 19, 6.5, 0, 0, TAU); c.fill();
  }
  // sagging garland of little lights
  const sag = 16;
  c.strokeStyle = 'rgba(226,240,255,.65)'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(x - side, topY + 14); c.quadraticCurveTo(x, topY + 14 + sag * 2, x + side, topY + 14); c.stroke();
  const bulbCols = ['#ffd24a', '#ff8c66', '#6fe9ff', '#ff9bd2', '#9ff28a'];
  for (let i = 1; i <= 8; i++) {
    const u = i / 9;
    const bx = x - side + u * side * 2;
    const by = topY + 14 + 2 * (1 - u) * u * sag * 2;
    const col = bulbCols[i % bulbCols.length];
    const tw = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.4);
    c.save(); c.globalCompositeOperation = 'lighter';
    drawGlow(c, bx, by + 3, 13, col, 0.35 * tw);
    c.restore();
    c.fillStyle = col; c.beginPath(); c.arc(bx, by + 3, 2.6, 0, TAU); c.fill();
  }
  // sign board
  const bw = isFinish ? 138 : 112, bh = isFinish ? 42 : 34, byy = topY - 8;
  // snow cap behind sign
  c.fillStyle = '#c9e2f4'; roundRectPath(c, x - bw / 2 - 4, byy - 8, bw + 8, bh + 12, 14); c.fill();
  c.fillStyle = '#f6fcff'; roundRectPath(c, x - bw / 2 - 1, byy - 11, bw + 2, bh + 10, 13); c.fill();
  c.fillStyle = isFinish ? '#b57a1e' : '#0e6e78';
  roundRectPath(c, x - bw / 2, byy, bw, bh, 11); c.fill();
  const bg = c.createLinearGradient(0, byy, 0, byy + bh);
  if (isFinish) { bg.addColorStop(0, '#ffe377'); bg.addColorStop(0.5, '#ffd23f'); bg.addColorStop(1, '#f2a421'); }
  else { bg.addColorStop(0, '#25cdbf'); bg.addColorStop(1, '#0d8d98'); }
  c.fillStyle = bg; roundRectPath(c, x - bw / 2 + 2.5, byy + 2.5, bw - 5, bh - 5, 9); c.fill();
  // rounded highlights
  c.fillStyle = 'rgba(255,255,255,.28)'; roundRectPath(c, x - bw / 2 + 9, byy + 5, bw - 18, 5, 2.5); c.fill();
  if (isFinish) {
    // checkered ends
    for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) {
      c.fillStyle = (ix + iy) % 2 ? '#2a2004' : '#fff6d8';
      c.fillRect(x - bw / 2 + 7 + ix * 7, byy + 11 + iy * 7, 7, 7);
      c.fillRect(x + bw / 2 - 21 + ix * 7, byy + 11 + iy * 7, 7, 7);
    }
  }
  c.fillStyle = isFinish ? '#2a2004' : '#ffffff';
  c.font = '900 ' + (isFinish ? 23 : 17) + 'px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(isFinish ? 'FINISH' : 'START', x, byy + bh / 2 + 1.5);
  // snow clumps on the top of the sign
  c.fillStyle = '#f6fcff';
  for (const bx of [-bw * 0.32, -bw * 0.08, bw * 0.2, bw * 0.36]) {
    c.beginPath(); c.ellipse(x + bx, byy - 8, 10, 4.5, 0, 0, TAU); c.fill();
  }
  // icicles dangling from sign
  c.fillStyle = 'rgba(188,232,255,.9)';
  const ics = isFinish ? [-56, -42, 40, 58] : [-41, 39];
  for (const ix of ics) {
    c.beginPath(); c.moveTo(x + ix - 2.5, byy + bh - 1); c.lineTo(x + ix + 2.5, byy + bh - 1); c.lineTo(x + ix, byy + bh + 11); c.closePath(); c.fill();
  }
  // hanging lanterns on both posts
  drawLantern(c, x - side + 14, topY + 32, 0.66, t, isFinish ? 4.2 : 2.4, isFinish ? '#ffd56b' : '#ffb44d');
  drawLantern(c, x + side - 14, topY + 32, 0.66, t, isFinish ? 7.1 : 5.3, isFinish ? '#ffd56b' : '#ffb44d');
  if (isFinish) {
    // fluttering checkered flags on top
    for (const sx of [-side, side]) {
      const wav = Math.sin(t * 5.2 + sx) * 3;
      c.fillStyle = '#fff6e4';
      c.beginPath(); c.moveTo(x + sx, topY - 2); c.quadraticCurveTo(x + sx + 12, topY - 6 + wav, x + sx + 26, topY + 1 + wav); c.lineTo(x + sx, topY + 12); c.closePath(); c.fill();
      c.fillStyle = '#1b2740';
      c.beginPath(); c.moveTo(x + sx, topY - 2); c.quadraticCurveTo(x + sx + 7, topY - 4 + wav * 0.5, x + sx + 13, topY - 2.5 + wav * 0.5); c.lineTo(x + sx, topY + 5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(x + sx + 13, topY + 3 + wav * 0.5); c.lineTo(x + sx + 26, topY + 1 + wav); c.lineTo(x + sx + 19, topY + 8); c.closePath(); c.fill();
    }
  }
  c.restore();
}

/* ---------- icicle hazards ---------- */
function drawIcicleShape(c, x, topY, len, w, alpha = 1, dx = 0) {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x + dx, topY);
  const g = c.createLinearGradient(0, 0, 0, len);
  g.addColorStop(0, '#f4fcff'); g.addColorStop(0.35, '#b9e8ff'); g.addColorStop(0.8, '#69c1f1'); g.addColorStop(1, '#d8f4ff');
  c.beginPath();
  c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0);
  c.quadraticCurveTo(w * 0.42, len * 0.38, w * 0.12, len * 0.82);
  c.lineTo(w * 0.02, len);
  c.lineTo(-w * 0.12, len * 0.82);
  c.quadraticCurveTo(-w * 0.46, len * 0.42, -w / 2, 0);
  c.closePath();
  c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(26,92,142,.5)'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.88)'; c.lineWidth = w * 0.13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-w * 0.2, len * 0.12); c.quadraticCurveTo(-w * 0.26, len * 0.4, -w * 0.08, len * 0.66); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.78)'; c.beginPath(); c.arc(w * 0.13, len * 0.3, w * 0.1, 0, TAU); c.fill();
  c.restore();
}

function drawIcicleHanger(c, ic, t) {
  const x = ic.x, gy = ic.groundY, by = ic.beamY, beamY = by + 4;
  c.save();
  // posts
  for (const dx of [-58, 58]) {
    c.fillStyle = 'rgba(4,12,28,.25)';
    c.beginPath(); c.ellipse(x + dx, gy + 1, 18, 6, 0, 0, TAU); c.fill();
    c.fillStyle = '#482e2a';
    roundRectPath(c, x + dx - 6.5, beamY - 6, 13, gy - beamY + 14, 4); c.fill();
    c.fillStyle = '#6f4a3f';
    roundRectPath(c, x + dx - 6.5, beamY - 6, 4.5, gy - beamY + 14, 2); c.fill();
    c.fillStyle = '#f1f9ff';
    c.beginPath(); c.ellipse(x + dx, gy - 2, 18, 6, 0, 0, TAU); c.fill();
  }
  // braces
  c.strokeStyle = '#52352f'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 58, beamY + 48); c.lineTo(x - 28, beamY + 5); c.moveTo(x + 58, beamY + 48); c.lineTo(x + 28, beamY + 5); c.stroke();
  // beam
  roundRectPath(c, x - 70, beamY - 7, 140, 14, 5); c.fillStyle = '#5b3a32'; c.fill();
  roundRectPath(c, x - 70, beamY - 7, 140, 5, 2.5); c.fillStyle = '#805749'; c.fill();
  c.fillStyle = '#ffd23f'; roundRectPath(c, x - 66, beamY, 9, 4, 1.5); c.fill(); roundRectPath(c, x + 57, beamY, 9, 4, 1.5); c.fill();
  // snow blanket along the beam
  c.fillStyle = '#f2faff';
  c.beginPath();
  c.moveTo(x - 66, beamY - 7);
  c.quadraticCurveTo(x - 36, beamY - 20, x - 4, beamY - 15);
  c.quadraticCurveTo(x + 30, beamY - 21, x + 66, beamY - 7);
  c.quadraticCurveTo(x + 30, beamY - 10, x, beamY - 8);
  c.quadraticCurveTo(x - 30, beamY - 10, x - 66, beamY - 7);
  c.fill();
  // decorative smaller icicles
  const small = [[-48, 26, 8], [-34, 40, 9], [-22, 22, 7], [24, 34, 8], [38, 24, 7], [51, 42, 9]];
  for (const s of small) drawIcicleShape(c, x + s[0], beamY + 7, s[1], s[2], 0.92, 0);
  // snow dust if shaking
  if (ic.state === 'shake') {
    for (let k = 0; k < 4; k++) {
      const ph = ((t * 2.3 + k * 0.27) % 1);
      c.globalAlpha = (1 - ph) * 0.7; c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(x - 20 + k * 13 + Math.sin(k * 3 + t * 20) * 3, beamY + 8 + ph * 26, 2 + k * 0.3, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

function drawIcicleParts(c, level, view, t) {
  for (const ic of level.icicles) {
    if (ic.x < view.left - 90 || ic.x > view.right + 90) continue;
    if (ic.state === 'hang') {
      drawIcicleShape(c, ic.x, ic.topY, ic.len, 17, 1, 0);
      const gl = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.6 + ic.seed));
      drawSparkle(c, ic.x + 2, ic.topY + ic.len * 0.42, 6 + gl * 3, 0.25 + gl * 0.6, '#e8fbff');
    } else if (ic.state === 'shake') {
      const dx = Math.sin(ic.timer * 92 + ic.seed) * 2.6;
      drawIcicleShape(c, ic.x, ic.topY, ic.len, 17, 1, dx);
      drawSparkle(c, ic.x + 3, ic.topY + ic.len * 0.5, 10, 0.9, '#ffffff');
    } else if (ic.state === 'fall') {
      c.save();
      c.globalAlpha = 0.25; c.strokeStyle = '#dff6ff'; c.lineWidth = 2; c.lineCap = 'round';
      for (const dx of [-5, 0, 5]) { c.beginPath(); c.moveTo(ic.x + dx, ic.y - 12); c.lineTo(ic.x + dx, ic.y - 34); c.stroke(); }
      c.restore();
      drawIcicleShape(c, ic.x, ic.y, ic.len, 17, 1, 0);
    }
  }
}

/* ---------- chasm backdrops ---------- */
function drawGapBackdrops(c, level, view, t, theme) {
  for (const g of level.gaps) {
    if (g.x1 < view.left - 40 || g.x0 > view.right + 40) continue;
    const bottom = view.bottom + 320;
    const wgap = g.x1 - g.x0, mid = (g.x0 + g.x1) / 2;
    const top = Math.min(g.y0, g.y1) - 6;
    // The canyon's far rim runs from the launch lip to the landing rim with a gentle dip, so
    // the gap reads as an open valley between two cliffs instead of a floating rectangle.
    const dip = 22 + Math.min(34, Math.abs(g.y1 - g.y0) * 0.12);
    const edgeY = (x) => {
      const u = clamp((x - g.x0) / wgap, 0, 1);
      return lerp(g.y0, g.y1, u) + dip * Math.pow(Math.sin(u * PI), 0.8) + Math.sin(u * 17 + g.id * 2.3) * (2.5 + 2.5 * Math.sin(u * PI));
    };
    const clipGap = () => {
      c.beginPath();
      c.moveTo(g.x0, edgeY(g.x0));
      for (let x = g.x0; x <= g.x1 + 0.01; x += 10) c.lineTo(Math.min(x, g.x1), edgeY(x));
      c.lineTo(g.x1, bottom); c.lineTo(g.x0, bottom);
      c.closePath();
    };
    clipGap();
    const grad = c.createLinearGradient(0, top, 0, top + 440);
    grad.addColorStop(0, '#6a79a8');
    grad.addColorStop(0.12, '#3c5f90');
    grad.addColorStop(0.42, '#1a3963');
    grad.addColorStop(1, '#06162e');
    c.fillStyle = grad; c.fill();

    c.save();
    clipGap(); c.clip();
    // warm haze glowing at the mouth of the valley
    const glow = c.createLinearGradient(0, top, 0, top + 125);
    glow.addColorStop(0, 'rgba(255,178,140,.52)'); glow.addColorStop(1, 'rgba(255,178,140,0)');
    c.fillStyle = glow; c.fillRect(g.x0, top, wgap, 135);
    // layered distant ridges deep in the canyon
    for (let L = 0; L < 2; L++) {
      const by = top + 104 + L * 52;
      const ridgeY = (x) => {
        const u = (x - g.x0) / wgap;
        return by + Math.sin(u * (5.2 + L * 2.4) + g.id * 1.7 + L * 2) * (11 - L * 4) + Math.sin(u * 13.5 + L * 1.3 + g.id) * 3.5;
      };
      c.beginPath(); c.moveTo(g.x0 - 4, bottom);
      for (let x = g.x0 - 4; x <= g.x1 + 4; x += 10) c.lineTo(x, ridgeY(x));
      c.lineTo(g.x1 + 4, bottom); c.closePath();
      c.fillStyle = L === 0 ? 'rgba(86,114,162,.55)' : 'rgba(38,66,108,.84)';
      c.fill();
      c.strokeStyle = L === 0 ? 'rgba(236,206,214,.36)' : 'rgba(150,190,228,.2)';
      c.lineWidth = 2.2; c.lineJoin = 'round';
      c.beginPath();
      for (let x = g.x0 - 4; x <= g.x1 + 4; x += 10) { const y = ridgeY(x); if (x === g.x0 - 4) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    }
    // frozen waterfall streaks hugging the two cliff walls
    c.globalAlpha = 0.34;
    const fgTop = Math.min(g.y0, g.y1);
    const fg = c.createLinearGradient(0, fgTop, 0, fgTop + 330);
    fg.addColorStop(0, 'rgba(196,236,255,.95)'); fg.addColorStop(0.5, 'rgba(114,190,236,.5)'); fg.addColorStop(1, 'rgba(114,190,236,0)');
    c.fillStyle = fg;
    for (const side of [0, 1]) {
      const wx = side === 0 ? g.x0 + 9 : g.x1 - 27;
      const baseY = side === 0 ? g.y0 + 3 : g.y1 + 3;
      const bottomWf = Math.max(g.y0, g.y1) + 240;
      c.beginPath();
      c.moveTo(wx, baseY); c.lineTo(wx + 10, baseY);
      c.lineTo(wx + 10 + Math.sin(t * 0.8 + wx) * 3, bottomWf); c.lineTo(wx + 5, bottomWf + 46);
      c.lineTo(wx - 2 + Math.sin(t * 0.8 + wx) * 3, bottomWf - 8); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
    // drifting mist bands deep down the gap
    for (let k = 0; k < 3; k++) {
      const my = top + 178 + k * 56 + Math.sin(t * 0.25 + k * 2 + g.id) * 8;
      const mx = mid + Math.sin(t * 0.16 + k * 1.9 + g.id) * wgap * 0.14;
      c.save(); c.globalAlpha = 0.24 - k * 0.045;
      c.fillStyle = '#9ccfef';
      c.beginPath(); c.ellipse(mx, my, wgap * 0.38, 12, 0, 0, TAU); c.fill();
      c.restore();
    }
    // tiny warm village lights far below
    for (let k = 0; k < 5; k++) {
      const lx = g.x0 + wgap * (0.2 + hash2(g.id, k, 5) * 0.6);
      const ly = top + 140 + hash2(g.id, k, 9) * 140;
      const tw = 0.6 + 0.4 * Math.sin(t * 1.8 + k * 2 + g.id);
      c.save(); c.globalCompositeOperation = 'lighter';
      drawGlow(c, lx, ly, 12, '#ffbf5e', 0.35 * tw);
      c.restore();
      c.fillStyle = 'rgba(255,222,150,.9)'; c.beginPath(); c.arc(lx, ly, 1.8, 0, TAU); c.fill();
    }
    // inner shadow hugging both cliff walls
    const shW = Math.min(36, wgap * 0.22);
    const shL = c.createLinearGradient(g.x0, 0, g.x0 + shW, 0);
    shL.addColorStop(0, 'rgba(3,10,24,.55)'); shL.addColorStop(1, 'rgba(3,10,24,0)');
    c.fillStyle = shL; c.fillRect(g.x0, top - 10, shW, bottom - top + 10);
    const shR = c.createLinearGradient(g.x1 - shW, 0, g.x1, 0);
    shR.addColorStop(0, 'rgba(3,10,24,0)'); shR.addColorStop(1, 'rgba(3,10,24,.55)');
    c.fillStyle = shR; c.fillRect(g.x1 - shW, top - 10, shW, bottom - top + 10);
    c.restore();

    // snowy far rim + tiny distant pines standing along the ridge line
    c.save();
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const pass of [[5.5, 'rgba(104,128,180,.7)'], [2.4, 'rgba(248,240,255,.86)']]) {
      c.strokeStyle = pass[1]; c.lineWidth = pass[0];
      c.beginPath();
      for (let x = g.x0; x <= g.x1 + 0.01; x += 10) {
        const px = Math.min(x, g.x1), py = edgeY(px) + 1.5;
        if (x === g.x0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();
    }
    c.beginPath(); c.rect(g.x0 + 10, top - 140, wgap - 20, bottom - top + 170); c.clip();
    for (let k = 0; k < 7; k++) {
      const u = 0.1 + hash2(g.id, k, 71) * 0.8;
      const px = g.x0 + wgap * u, py = edgeY(px) + 1;
      const ph = 16 + hash2(g.id, k, 73) * 16;
      c.fillStyle = 'rgba(20,44,76,.86)';
      for (let j = 0; j < 3; j++) {
        const w2 = ph * (0.34 - j * 0.075), yb = py - ph * (0.16 + j * 0.25), yt = yb - ph * 0.44;
        c.beginPath(); c.moveTo(px, yt); c.lineTo(px + w2, yb); c.lineTo(px - w2, yb); c.closePath(); c.fill();
      }
      c.fillStyle = 'rgba(222,234,250,.55)';
      c.beginPath(); c.moveTo(px, py - ph); c.lineTo(px + ph * 0.1, py - ph * 0.66); c.lineTo(px - ph * 0.1, py - ph * 0.66); c.closePath(); c.fill();
    }
    c.restore();
  }
}

/* ---------- terrain ---------- */
function drawTerrain(c, level, view, t, theme) {
  const bottom = view.bottom + 320;
  // shared rock gradient is view-relative for consistent lighting
  const rockGrad = c.createLinearGradient(0, view.top - 80, 0, Math.max(view.bottom + 120, view.top + 500));
  rockGrad.addColorStop(0, theme.rockTop);
  rockGrad.addColorStop(0.42, theme.rockMid);
  rockGrad.addColorStop(1, theme.rockLow);

  for (let ci = 0; ci < level.chunks.length; ci++) {
    const ch = level.chunks[ci], pts = ch.points;
    if (ch.x1 < view.left - 70 || ch.x0 > view.right + 70) continue;
    // visible slice indices
    let i0 = 0;
    while (i0 < pts.length - 1 && pts[i0 + 1].x < view.left - 50) i0++;
    let i1 = pts.length - 1;
    while (i1 > i0 && pts[i1 - 1].x > view.right + 50) i1--;
    if (i1 - i0 < 1) continue;

    // body
    c.beginPath();
    c.moveTo(pts[i0].x, pts[i0].y);
    for (let i = i0 + 1; i <= i1; i++) c.lineTo(pts[i].x, pts[i].y);
    c.lineTo(pts[i1].x, bottom);
    c.lineTo(pts[i0].x, bottom);
    c.closePath();
    c.fillStyle = rockGrad;
    c.fill();

    // layered ice-rock interior: soft diagonal strata, embedded slabs and frost glints
    c.save();
    c.clip();
    c.lineCap = 'round'; c.lineJoin = 'round';
    const strataStep = 46;
    let si = 0;
    for (let sy = Math.floor((view.top - 60) / strataStep) * strataStep; sy < bottom + 140; sy += strataStep, si++) {
      const h = hash1(si * 3.7 + level.seed * 0.13);
      const thick = strataStep * (0.5 + h * 0.42);
      const y0 = sy + (hash1(si * 9.1 + 2) - 0.5) * 20;
      const tilt = (si & 1 ? 1 : -1) * (18 + h * 16);
      c.globalAlpha = 1;
      c.beginPath();
      c.moveTo(view.left - 140, y0);
      c.lineTo(view.right + 140, y0 + tilt);
      c.lineTo(view.right + 140, y0 + tilt + thick);
      c.lineTo(view.left - 140, y0 + thick);
      c.closePath();
      c.fillStyle = h > 0.5 ? 'rgba(132,180,230,.075)' : 'rgba(3,12,30,.22)';
      c.fill();
      c.globalAlpha = 0.55;
      c.strokeStyle = 'rgba(6,18,42,.26)'; c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(view.left - 140, y0 + thick); c.lineTo(view.right + 140, y0 + tilt + thick);
      c.stroke();
    }
    // embedded angular rock slabs with frosted top edges
    const CW = 138, CH = 78;
    const gx0 = Math.floor((view.left - 150) / CW), gx1 = Math.ceil((view.right + 150) / CW);
    const gy0 = Math.floor((view.top - 90) / CH), gy1 = Math.ceil(bottom / CH);
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const h = hash2(gx, gy, level.seed + 41);
        if (h < 0.46) continue;
        const row = gy & 1;
        const cx = gx * CW + row * CW * 0.55 + (hash2(gx, gy, 5) - 0.5) * 46;
        const cy = gy * CH + (hash2(gx, gy, 11) - 0.5) * 28;
        const w = CW * (0.36 + hash2(gx, gy, 19) * 0.4), hh = CH * (0.32 + hash2(gx, gy, 23) * 0.36);
        const sk = (hash2(gx, gy, 29) - 0.5) * w * 0.6;
        // slab body
        c.globalAlpha = 0.5 + h * 0.35;
        c.fillStyle = h > 0.84 ? 'rgba(92,138,192,.22)' : 'rgba(7,19,44,.34)';
        c.beginPath();
        c.moveTo(cx - w * 0.5, cy + hh * 0.18);
        c.lineTo(cx - w * 0.24 + sk, cy - hh * 0.5);
        c.lineTo(cx + w * 0.3 + sk * 0.45, cy - hh * 0.36);
        c.lineTo(cx + w * 0.5, cy + hh * 0.24);
        c.lineTo(cx + w * 0.12, cy + hh * 0.5);
        c.lineTo(cx - w * 0.3, cy + hh * 0.42);
        c.closePath();
        c.fill();
        // frosted rim light along the upper edges
        c.globalAlpha = 0.42;
        c.strokeStyle = h > 0.84 ? 'rgba(196,228,255,.62)' : 'rgba(150,196,240,.42)';
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(cx - w * 0.5, cy + hh * 0.18);
        c.lineTo(cx - w * 0.24 + sk, cy - hh * 0.5);
        c.lineTo(cx + w * 0.3 + sk * 0.45, cy - hh * 0.36);
        c.stroke();
        // shady lower facet
        c.globalAlpha = 0.3;
        c.strokeStyle = theme.rockLine; c.lineWidth = 2;
        c.beginPath();
        c.moveTo(cx - w * 0.3, cy + hh * 0.42);
        c.lineTo(cx + w * 0.12, cy + hh * 0.5);
        c.lineTo(cx + w * 0.5, cy + hh * 0.24);
        c.stroke();
      }
    }
    // frost glints and tiny ice veins just below the surface
    const glintStep = 54;
    for (let gx = Math.floor((view.left - 40) / glintStep); gx <= Math.ceil((view.right + 40) / glintStep); gx++) {
      const h = hash2(gx, 7, level.seed + 91);
      const gy = level.terrainYAt(gx * glintStep);
      if (gy === null) continue;
      const px = gx * glintStep + h * 34, depth = 24 + h * 128;
      const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + gx * 2.1);
      c.globalAlpha = 0.22 + tw * 0.42;
      c.fillStyle = h > 0.5 ? '#d6ecff' : '#93d2f7';
      c.beginPath(); c.arc(px, gy + depth, 1.3 + h * 1.5, 0, TAU); c.fill();
      if (h > 0.68) {
        c.globalAlpha = 0.2 + tw * 0.32;
        c.strokeStyle = '#e2f5ff'; c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(px - 5, gy + depth); c.lineTo(px + 5, gy + depth);
        c.moveTo(px, gy + depth - 5); c.lineTo(px, gy + depth + 5);
        c.stroke();
      }
    }
    c.restore();
    c.globalAlpha = 1;

    // snow cap (blue underside, soft body, bright top)
    const tracePath = () => {
      c.beginPath();
      c.moveTo(pts[i0].x, pts[i0].y);
      for (let i = i0 + 1; i <= i1; i++) c.lineTo(pts[i].x, pts[i].y);
    };
    c.lineJoin = 'round'; c.lineCap = 'round';
    tracePath(); c.strokeStyle = 'rgba(96,140,184,.78)'; c.lineWidth = 20; c.stroke();
    tracePath(); c.strokeStyle = '#d5e8f8'; c.lineWidth = 16; c.stroke();
    tracePath(); c.strokeStyle = theme.snow; c.lineWidth = 11; c.stroke();
    tracePath(); c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 3.6; c.stroke();

    // fluffy snow tufts along the surface
    c.fillStyle = theme.snow;
    for (let i = i0; i <= i1; i++) {
      const p = pts[i];
      const hh = (i * 7 + ci * 13 + level.seed) % 9;
      if (hh < 2) {
        const rx = 7 + ((i * 5 + ci) % 5) * 1.6;
        c.beginPath(); c.ellipse(p.x + 2, p.y - 4.5, rx, 3.8 + (hh % 2), -0.05, 0, TAU); c.fill();
      } else if (hh === 5) {
        c.beginPath(); c.ellipse(p.x - 1, p.y - 3.5, 5.5, 3, 0.1, 0, TAU); c.fill();
      }
    }

    // icy patches
    let i = i0;
    while (i <= i1) {
      if (pts[i].mat !== 'ice') { i++; continue; }
      let j = i;
      while (j + 1 <= i1 && pts[j + 1].mat === 'ice') j++;
      const startIdx = Math.max(i0, i - 1);
      const icePath = () => {
        c.beginPath();
        c.moveTo(pts[startIdx].x, pts[startIdx].y);
        for (let k = startIdx + 1; k <= j; k++) c.lineTo(pts[k].x, pts[k].y);
      };
      icePath(); c.strokeStyle = 'rgba(44,150,210,.55)'; c.lineWidth = 17; c.stroke();
      icePath(); c.strokeStyle = 'rgba(142,226,255,.92)'; c.lineWidth = 11.5; c.stroke();
      icePath(); c.strokeStyle = 'rgba(240,252,255,.9)'; c.lineWidth = 3.2; c.setLineDash([18, 13]); c.lineDashOffset = -t * 14; c.stroke(); c.setLineDash([]);
      for (let k = startIdx + 1; k <= j; k += 3) {
        const p = pts[k], tw = 0.5 + 0.5 * Math.sin(t * 2.7 + k * 1.3);
        drawSparkle(c, p.x + 3, p.y - 1, 5 + tw * 3, 0.35 + tw * 0.55, '#ffffff');
      }
      i = j + 1;
    }
  }

  // wooden trim under the snow on ramp sections
  for (const f of level.features) {
    if (f.kind !== 'ramp') continue;
    if (f.x1 < view.left - 40 || f.x0 > view.right + 40) continue;
    // find points in the feature range across chunks
    for (const ch of level.chunks) {
      if (ch.x1 < f.x0 || ch.x0 > f.x1) continue;
      const pts = ch.points.filter(p => p.x >= f.x0 - 0.1 && p.x <= f.x1 + 0.1);
      if (pts.length < 2) continue;
      c.save();
      c.beginPath(); c.moveTo(pts[0].x, pts[0].y + 11);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y + 11);
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = 'rgba(70,40,26,.55)'; c.lineWidth = 6; c.stroke();
      c.strokeStyle = '#b4774b'; c.lineWidth = 3.4; c.stroke();
      c.strokeStyle = 'rgba(238,190,140,.7)'; c.lineWidth = 1.2; c.setLineDash([9, 8]); c.stroke();
      c.restore();
    }
  }
}

/* ---------- breakable bridges ---------- */
function drawBridges(c, level, view, t) {
  for (const br of level.bridges) {
    if (br.x1 < view.left - 120 || br.x0 > view.right + 120) continue;
    const deg = Math.atan2(br.y1 - br.y0, br.x1 - br.x0);
    const postH = 64;
    // post tops as anchor points (vertical posts)
    const pa = { x: br.x0 - 9, y: br.y0 + 2 }, pb = { x: br.x1 + 9, y: br.y1 + 2 };
    // posts
    for (const p of [pa, pb]) {
      const pg = c.createLinearGradient(p.x - 7, 0, p.x + 7, 0);
      pg.addColorStop(0, '#382726'); pg.addColorStop(0.45, '#7b5547'); pg.addColorStop(1, '#382726');
      roundRectPath(c, p.x - 7, p.y - postH - 10, 14, postH + 22, 4); c.fillStyle = pg; c.fill();
      c.fillStyle = '#f1f9ff'; c.beginPath(); c.ellipse(p.x, p.y - postH - 9, 10, 5, 0, 0, TAU); c.fill();
      // rope wraps
      c.strokeStyle = '#d9bb8d'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(p.x - 7, p.y - postH + 4); c.lineTo(p.x + 7, p.y - postH + 8); c.moveTo(p.x - 7, p.y - postH + 9); c.lineTo(p.x + 7, p.y - postH + 13); c.stroke();
      drawLantern(c, p.x, p.y - postH + 18, 0.6, t, br.id * 5 + (p === pa ? 1 : 2), '#ffb44d');
    }
    // upper hand rope, sagging
    const sag = 15;
    c.strokeStyle = 'rgba(50,34,30,.75)'; c.lineWidth = 4.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(pa.x, pa.y - postH + 6); c.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - postH + 6 + sag * 2, pb.x, pb.y - postH + 6); c.stroke();
    c.strokeStyle = '#d8bd92'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(pa.x, pa.y - postH + 6); c.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - postH + 6 + sag * 2, pb.x, pb.y - postH + 6); c.stroke();
    // vertical rope hangers
    c.strokeStyle = 'rgba(216,189,146,.65)'; c.lineWidth = 1.6;
    for (let k = 1; k < 4; k++) {
      const u = k / 4;
      const tx = lerp(pa.x, pb.x, u), tyTop = lerp(pa.y - postH + 6, pb.y - postH + 6, u) + 2 * (1 - u) * u * sag * 2;
      const dex = lerp(br.x0, br.x1, u), dey = lerp(br.y0, br.y1, u);
      c.beginPath(); c.moveTo(tx, tyTop); c.lineTo(dex, dey - 4); c.stroke();
    }

    // planks
    const n = br.n;
    const w = (br.x1 - br.x0) / n;
    for (let i = 0; i < n; i++) {
      if (i < br.brokenCount) continue;
      const ax = br.x0 + w * i, ay = lerp(br.y0, br.y1, i / n);
      const bx = br.x0 + w * (i + 1), by = lerp(br.y0, br.y1, (i + 1) / n);
      let jx = 0, jy = 0, rot = 0;
      if (br.state === 'breaking') {
        const urgency = 1 - clamp(br.timer / br.life, 0, 1);
        jx = Math.sin(t * 52 + i * 1.7) * 0.9 * urgency;
        jy = Math.cos(t * 47 + i * 2.1) * 0.7 * urgency;
      }
      c.save();
      c.translate((ax + bx) / 2 + jx, (ay + by) / 2 + jy);
      c.rotate(deg + rot);
      const pl = w + 1.5;
      // underside shadow
      roundRectPath(c, -pl / 2, -1, pl, 11, 3.5); c.fillStyle = '#3a2520'; c.fill();
      const wg = c.createLinearGradient(0, -5, 0, 8);
      wg.addColorStop(0, '#d6a26d'); wg.addColorStop(0.5, '#b77c4e'); wg.addColorStop(1, '#8e5c39');
      roundRectPath(c, -pl / 2 + 1, -5, pl - 2, 10.5, 3); c.fillStyle = wg; c.fill();
      // wood grain
      c.strokeStyle = 'rgba(84,48,28,.38)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-pl * 0.3, -1.5); c.lineTo(pl * 0.15, -0.6); c.moveTo(-pl * 0.12, 2.6); c.lineTo(pl * 0.32, 2.0); c.stroke();
      // snow dusting on top
      c.fillStyle = 'rgba(243,251,255,.92)';
      roundRectPath(c, -pl / 2 + 3, -7.2, pl - 6, 3.6, 1.8); c.fill();
      // cracks on doomed planks
      if (br.state === 'breaking' && i <= br.brokenCount + 1) {
        c.strokeStyle = '#3c2319'; c.lineWidth = 1.8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-pl * 0.2, -5); c.lineTo(-pl * 0.05, -1); c.lineTo(-pl * 0.14, 2); c.lineTo(pl * 0.02, 5);
        c.moveTo(pl * 0.22, -5); c.lineTo(pl * 0.12, -0.5); c.lineTo(pl * 0.24, 3); c.stroke();
      }
      c.restore();
    }
    // broken planks tumbling into the canyon
    for (const fp of br.brokenAnim) {
      c.save();
      c.translate(fp.x, fp.y); c.rotate(fp.rot); c.globalAlpha = fp.alpha;
      roundRectPath(c, -fp.w / 2, -4, fp.w, 9, 3); c.fillStyle = fp.shade; c.fill();
      roundRectPath(c, -fp.w / 2 + 2, -6, fp.w - 4, 3, 1.5); c.fillStyle = 'rgba(243,251,255,.8)'; c.fill();
      c.restore();
    }
  }
}
