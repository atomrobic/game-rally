/* ---------------- canvas setup & backdrop art ---------------- */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1280, H = 720, DPR = 1, VIEW_SCALE = 1;

function resizeCanvas() {
  W = Math.max(320, window.innerWidth || 1280);
  H = Math.max(240, window.innerHeight || 720);
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  VIEW_SCALE = clamp(W / 1280, 0.56, 1.38);
  if (typeof app !== 'undefined' && app) app.onResize && app.onResize();
}

const _rgbCache = {};
function hexToRgb(hex) {
  if (_rgbCache[hex]) return _rgbCache[hex];
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  const out = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  _rgbCache[hex] = out;
  return out;
}
function rgba(hex, a) {
  const c = hexToRgb(hex);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}
function roundRectPath(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

/* ---------- deterministic background furniture ---------- */
const STARS = (() => {
  const rng = mulberry32(9182), arr = [];
  for (let i = 0; i < 120; i++) arr.push({ u: rng(), v: rng() * 0.62, s: 0.6 + rng() * 1.5, ph: rng() * TAU, sp: 0.5 + rng() * 1.8, cross: rng() < 0.1 });
  return arr;
})();

const BG_PEAKS = (() => {
  const rng = mulberry32(77123);
  const defs = [
    { factor: 0.026, period: 1560, baseF: 0.055, hMin: 0.34, hMax: 0.48, colorKey: 'far', snowKey: 'farSnow', count: 3, alpha: 0.92 },
    { factor: 0.058, period: 1710, baseF: 0.105, hMin: 0.25, hMax: 0.36, colorKey: 'mid', snowKey: 'midSnow', count: 3, alpha: 0.97 },
    { factor: 0.11, period: 1480, baseF: 0.168, hMin: 0.17, hMax: 0.25, colorKey: 'near', snowKey: 'nearSnow', count: 4, alpha: 1 }
  ];
  return defs.map(def => {
    const peaks = [];
    for (let i = 0; i < def.count; i++) {
      const cx = ((i + 0.5) / def.count) * def.period + (rng() - 0.5) * 150;
      const w = (def.period / def.count) * (0.95 + rng() * 0.45);
      const h = (def.hMin + rng() * (def.hMax - def.hMin)) * 720;
      const skew = (rng() - 0.5) * 0.13;
      peaks.push({ x: cx, w, h, skew, ridge: rng(), seed: Math.floor(rng() * 1e5) });
    }
    return Object.assign({}, def, { peaks });
  });
})();

const BG_FOREST_TREES = (() => {
  const rng = mulberry32(5151), arr = [];
  for (let i = 0; i < 64; i++) arr.push({ x: i * 31 + rng() * 20, h: 22 + rng() * 30, w: 12 + rng() * 12, tint: rng() });
  return arr;
})();
const BG_FAR_CABINS = (() => {
  const rng = mulberry32(2244), arr = [];
  for (let i = 0; i < 12; i++) arr.push({ x: i * 168 + 40 + rng() * 60, s: 0.65 + rng() * 0.4, flip: rng() < 0.5, warm: rng() });
  return arr;
})();

/* ---------- sky, stars, moon, aurora ---------- */
function drawSky(theme, horizon) {
  const g = ctx.createLinearGradient(0, 0, 0, Math.max(horizon + 40, H * 0.72));
  g.addColorStop(0, theme.sky[0]);
  g.addColorStop(0.3, theme.sky[1]);
  g.addColorStop(0.58, theme.sky[2]);
  g.addColorStop(0.82, theme.sky[3]);
  g.addColorStop(1, theme.sky[4]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // warm band at the horizon, fading into twilight valley tones below
  const hg = ctx.createLinearGradient(0, horizon - 90, 0, H);
  hg.addColorStop(0, 'rgba(255,180,130,0)');
  hg.addColorStop(0.22, theme.glow);
  hg.addColorStop(0.52, 'rgba(38,48,92,.62)');
  hg.addColorStop(1, '#0a1830');
  ctx.fillStyle = hg;
  ctx.fillRect(0, horizon - 90, W, H - horizon + 90);
}

function drawStars(t, theme, horizon) {
  for (const st of STARS) {
    const x = st.u * W, y = st.v * H * 0.94;
    if (y > horizon - 20) continue;
    const fade = 1 - smooth((y - (horizon - 160)) / 140) * 0.7;
    const a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.sp + st.ph))) * theme.starAlpha * fade;
    const size = st.s * (H / 720 + 0.25);
    ctx.globalAlpha = a;
    ctx.fillStyle = st.cross ? '#d8f0ff' : '#ffffff';
    if (st.cross) {
      ctx.fillRect(x - size * 2.3, y - 0.55, size * 4.6, 1.1);
      ctx.fillRect(x - 0.55, y - size * 2.3, 1.1, size * 4.6);
    } else {
      ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawMoon(t, theme, horizon) {
  const k = Math.min(H / 720, 1.2);
  const mx = theme.moonX * W, my = Math.min(horizon - 130 * k, theme.moonY * H + 20);
  const r = 31 * k;
  const halo = ctx.createRadialGradient(mx, my, r * 0.3, mx, my, r * 5);
  halo.addColorStop(0, 'rgba(255,240,205,.28)');
  halo.addColorStop(0.35, 'rgba(255,225,180,.11)');
  halo.addColorStop(1, 'rgba(255,220,180,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(mx, my, r * 5, 0, TAU); ctx.fill();
  // crescent using even-odd fill
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, r, 0, TAU, false);
  ctx.arc(mx + r * 0.42, my - r * 0.12, r * 0.88, 0, TAU, false);
  ctx.fillStyle = theme.moon;
  ctx.fill('evenodd');
  ctx.restore();
  // faint planet-like star glint near the moon
  ctx.globalAlpha = 0.65 + 0.25 * Math.sin(t * 1.3);
  ctx.fillStyle = '#fff6dc';
  ctx.beginPath(); ctx.arc(mx - r * 2.1, my - r * 1.15, 1.7 * k, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
}

const AURORA_RIBBONS = [
  { yF: 0.15, ampF: 0.035, f1: 4.1, f2: 9.4, thickF: 0.19, speed: 0.23, phase: 0.4, c0: 0, c1: 1, rays: 22, alpha: 0.9 },
  { yF: 0.245, ampF: 0.052, f1: 3.4, f2: 8.1, thickF: 0.15, speed: -0.17, phase: 2.3, c0: 1, c1: 2, rays: 17, alpha: 0.7 },
  { yF: 0.085, ampF: 0.026, f1: 5.2, f2: 11.0, thickF: 0.11, speed: 0.31, phase: 4.7, c0: 0, c1: 2, rays: 13, alpha: 0.55 },
  { yF: 0.305, ampF: 0.035, f1: 2.8, f2: 7.3, thickF: 0.085, speed: -0.24, phase: 5.5, c0: 2, c1: 0, rays: 10, alpha: 0.36 }
];

function auroraCurve(r, u, t, horizonShift, thickMul) {
  const cy = r.yF * H + horizonShift;
  const wave = Math.sin(u * r.f1 + t * r.speed + r.phase) * r.ampF * H
    + Math.sin(u * r.f2 - t * r.speed * 1.7 + r.phase * 2.1) * r.ampF * 0.36 * H;
  const rayBias = 0.5 + 0.5 * Math.sin(u * 13 + t * 0.42 + r.phase * 3);
  return cy + wave - thickMul * r.thickF * H * 0.5 + rayBias * 4;
}
function auroraThickness(r, u, t) {
  return r.thickF * H * (0.62 + 0.38 * Math.pow(0.5 + 0.5 * Math.sin(u * 6.2 + t * 0.28 + r.phase), 0.8));
}

function drawAurora(t, theme, horizon) {
  const hs = (horizon - H * 0.62) * 0.45;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const colors = theme.aurora;
  const steps = 46;
  for (const r of AURORA_RIBBONS) {
    const cA = colors[r.c0 % colors.length], cB = colors[r.c1 % colors.length];
    // ribbon body
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, x = u * W, y = auroraCurve(r, u, t, hs, 0.55);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const u = i / steps, x = u * W, y = auroraCurve(r, u, t, hs, 0.55) + auroraThickness(r, u, t) + 8;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const topY = r.yF * H + hs - r.thickF * H * 0.7, botY = topY + r.thickF * H * 1.5 + 24;
    const grad = ctx.createLinearGradient(0, topY, 0, botY);
    const a = r.alpha * theme.auroraAlpha;
    grad.addColorStop(0, rgba(cA, 0));
    grad.addColorStop(0.34, rgba(cA, 0.08 * a));
    grad.addColorStop(0.68, rgba(cB, 0.26 * a));
    grad.addColorStop(0.9, rgba(cB, 0.34 * a));
    grad.addColorStop(1, rgba(cB, 0));
    ctx.fillStyle = grad;
    ctx.fill();

    // vertical curtain rays, clipped to the ribbon
    ctx.save();
    ctx.clip();
    const rays = r.rays;
    ctx.fillStyle = cB;
    for (let k = 0; k < rays; k++) {
      const jitter = 0.22 * Math.sin(t * 0.19 + k * 1.73 + r.phase);
      const u = clamp((k + 0.5 + jitter) / rays, 0, 1);
      const x = u * W - W / rays * 0.15;
      const yTop = auroraCurve(r, u, t, hs, 0.55) - 8;
      const rayH = auroraThickness(r, u, t) * (1.15 + 0.4 * Math.sin(k * 2.4 + r.phase));
      const rayW = (W / rays) * (0.2 + 0.22 * (0.5 + 0.5 * Math.sin(k * 1.3 + t * 0.3)));
      const pulse = 0.5 + 0.5 * Math.sin(k * 2.73 + t * (0.55 + 0.4 * Math.sin(k)) + r.phase);
      ctx.globalAlpha = (0.045 + 0.075 * pulse) * a;
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(x + rayW, yTop);
      ctx.lineTo(x + rayW * 1.5 + 10, yTop + rayH);
      ctx.lineTo(x + 10, yTop + rayH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ---------- mountain ranges ---------- */
function peakPolygon(pk, cx, baseY, k, thin) {
  const w = pk.w * k, h = pk.h * k;
  const sx = cx + pk.skew * w;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.5, baseY + 8);
  ctx.lineTo(cx - w * 0.31, baseY - h * 0.34);
  ctx.lineTo(cx - w * 0.14 + pk.skew * w * 0.6, baseY - h * 0.7);
  ctx.lineTo(sx, baseY - h);
  ctx.lineTo(sx + w * 0.13, baseY - h * 0.7);
  ctx.lineTo(cx + w * 0.3, baseY - h * 0.36);
  ctx.lineTo(cx + w * 0.5, baseY + 8);
  ctx.closePath();
  return { w, h, sx };
}

function drawMountainLayer(layer, scrollPx, horizon, theme) {
  const k = H / 720;
  const baseY = horizon + layer.baseF * H;
  const shift = ((scrollPx % layer.period) + layer.period) % layer.period;
  const color = theme[layer.colorKey], snow = theme[layer.snowKey];
  ctx.save();
  ctx.globalAlpha = layer.alpha;
  for (let rep = -1; rep * layer.period - shift < W + layer.period; rep++) {
    for (const pk of layer.peaks) {
      const cx = pk.x + rep * layer.period - shift;
      if (cx + pk.w * k * 0.6 < -20 || cx - pk.w * k * 0.6 > W + 20) continue;
      const info = peakPolygon(pk, cx, baseY, k);
      // base silhouette
      ctx.fillStyle = color;
      ctx.fill();
      // shaded right flank
      ctx.beginPath();
      ctx.moveTo(info.sx, baseY - info.h);
      ctx.lineTo(info.sx + info.w * 0.13, baseY - info.h * 0.7);
      ctx.lineTo(cx + info.w * 0.3, baseY - info.h * 0.36);
      ctx.lineTo(cx + info.w * 0.5, baseY + 8);
      ctx.lineTo(info.sx + info.w * 0.02, baseY + 8);
      ctx.closePath();
      ctx.fillStyle = 'rgba(8,18,46,.14)';
      ctx.fill();
      // snow cap with a jagged snowline
      const w = info.w, h = info.h, sx = info.sx, by = baseY;
      ctx.beginPath();
      ctx.moveTo(sx, by - h);
      ctx.lineTo(sx + w * 0.13, by - h * 0.7);
      ctx.lineTo(sx + w * 0.065, by - h * 0.57);
      ctx.lineTo(sx + w * 0.035, by - h * 0.66);
      ctx.lineTo(sx - w * 0.012, by - h * 0.55);
      ctx.lineTo(sx - w * 0.055, by - h * 0.67);
      ctx.lineTo(sx - w * 0.105, by - h * 0.58);
      ctx.lineTo(sx - w * 0.14 + pk.skew * w * 0.6, by - h * 0.7);
      ctx.closePath();
      ctx.fillStyle = snow;
      ctx.fill();
      // soft warm rim on the right edge of the snow
      ctx.beginPath();
      ctx.moveTo(sx, by - h);
      ctx.lineTo(sx + w * 0.13, by - h * 0.7);
      ctx.lineTo(sx + w * 0.075, by - h * 0.61);
      ctx.lineTo(sx + w * 0.04, by - h * 0.68);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,196,160,.34)';
      ctx.fill();
    }
  }
  // rolling ridge at the base of each range, fading into the valley below
  const rg = ctx.createLinearGradient(0, baseY - 20 * k, 0, baseY + 160 * k);
  rg.addColorStop(0, color);
  rg.addColorStop(0.45, color);
  rg.addColorStop(1, layer.colorKey === 'near' ? '#0b1c38' : 'rgba(15,32,62,.85)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 6 * k);
  for (let x = 0; x <= W + 24; x += 24) {
    const y = baseY + Math.sin((x + scrollPx * 0.35) / (150 * k)) * 5 * k + Math.sin((x - scrollPx * 0.2) / (61 * k)) * 2 * k;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H + 10); ctx.lineTo(0, H + 10); ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFarForest(scrollPx, horizon, theme) {
  const k = H / 720;
  const baseY = horizon + 0.205 * H;
  const period = 992;
  const shift = ((scrollPx % period) + period) % period;
  // rolling far hillside
  ctx.beginPath();
  ctx.moveTo(0, baseY + 12);
  for (let x = 0; x <= W + 20; x += 20) {
    const wx = x + scrollPx;
    const y = baseY + Math.sin(wx / (210 * k) + 0.7) * 9 * k + Math.sin(wx / (73 * k)) * 2.5 * k;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H + 10); ctx.lineTo(0, H + 10); ctx.closePath();
  const g = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 150 * k);
  g.addColorStop(0, theme.forestFar);
  g.addColorStop(1, '#0d203d');
  ctx.fillStyle = g; ctx.fill();

  // miniature pines
  for (let rep = -1; rep * period - shift < W + 60; rep++) {
    for (const tr of BG_FOREST_TREES) {
      const x = tr.x + rep * period - shift;
      if (x < -30 || x > W + 30) continue;
      const hill = Math.sin((x + scrollPx) / (210 * k) + 0.7) * 9 * k + Math.sin((x + scrollPx) / (73 * k)) * 2.5 * k;
      const yb = baseY + hill + 3;
      const th = tr.h * k * 0.9, tw = tr.w * k * 0.9;
      ctx.fillStyle = '#0f243f';
      ctx.beginPath();
      ctx.moveTo(x, yb - th);
      ctx.lineTo(x + tw * 0.55, yb - th * 0.38);
      ctx.lineTo(x + tw * 0.22, yb - th * 0.44);
      ctx.lineTo(x + tw * 0.7, yb);
      ctx.lineTo(x - tw * 0.7, yb);
      ctx.lineTo(x - tw * 0.22, yb - th * 0.44);
      ctx.lineTo(x - tw * 0.55, yb - th * 0.38);
      ctx.closePath();
      ctx.fill();
      // snow-dusted top
      ctx.fillStyle = 'rgba(205,229,250,.42)';
      ctx.beginPath();
      ctx.moveTo(x, yb - th);
      ctx.lineTo(x + tw * 0.28, yb - th * 0.62);
      ctx.lineTo(x + tw * 0.05, yb - th * 0.68);
      ctx.lineTo(x - tw * 0.1, yb - th * 0.58);
      ctx.lineTo(x - tw * 0.28, yb - th * 0.64);
      ctx.closePath();
      ctx.fill();
    }
  }
  // tiny far-away village cabins with glowing windows
  const cperiod = 2016;
  const cshift = ((scrollPx % cperiod) + cperiod) % cperiod;
  for (let rep = -1; rep * cperiod - cshift < W + 100; rep++) {
    for (const cab of BG_FAR_CABINS) {
      const x = cab.x + rep * cperiod - cshift;
      if (x < -50 || x > W + 50) continue;
      const yb = baseY + 26 * k + Math.sin((x + scrollPx) / (150 * k)) * 5 * k;
      const s = cab.s * k * 0.82;
      // glow
      const glow = ctx.createRadialGradient(x, yb - 10 * s, 1, x, yb - 10 * s, 32 * s);
      glow.addColorStop(0, 'rgba(255,196,98,.34)');
      glow.addColorStop(1, 'rgba(255,196,98,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 34 * s, yb - 44 * s, 68 * s, 68 * s);
      ctx.fillStyle = '#0d1f3a';
      roundRectPath(ctx, x - 18 * s, yb - 18 * s, 36 * s, 18 * s, 2 * s); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 25 * s, yb - 18 * s); ctx.lineTo(x, yb - 35 * s); ctx.lineTo(x + 25 * s, yb - 18 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(226,240,255,.78)';
      ctx.beginPath();
      ctx.moveTo(x - 25 * s, yb - 18 * s); ctx.lineTo(x, yb - 35 * s); ctx.lineTo(x + 14 * s, yb - 25 * s); ctx.lineTo(x + 4 * s, yb - 23 * s); ctx.lineTo(x - 5 * s, yb - 28 * s); ctx.lineTo(x - 16 * s, yb - 22 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(x - 4 * s, yb - 13 * s, 8 * s, 7 * s);
      if (cab.warm > 0.5) ctx.fillRect(x + 8 * s, yb - 13 * s, 5 * s, 6 * s);
    }
  }
  // atmospheric haze
  const hz = ctx.createLinearGradient(0, horizon - 30, 0, horizon + 190 * k);
  hz.addColorStop(0, 'rgba(255,175,140,0)');
  hz.addColorStop(0.45, theme.haze);
  hz.addColorStop(1, 'rgba(10,24,50,0)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, horizon - 30, W, 230 * k);
}

/* Complete parallax backdrop. scrollX is in world units. */
function drawBackdrop(t, scrollX, horizon, theme) {
  const k = H / 720;
  drawSky(theme, horizon);
  drawStars(t, theme, horizon);
  drawMoon(t, theme, horizon);
  drawAurora(t, theme, horizon);
  for (const layer of BG_PEAKS) {
    drawMountainLayer(layer, scrollX * layer.factor * VIEW_SCALE, horizon, theme);
  }
  drawFarForest(scrollX * 0.21 * VIEW_SCALE, horizon, theme);
  // horizon bloom
  const bloom = ctx.createLinearGradient(0, horizon - 110 * k, 0, horizon + 80 * k);
  bloom.addColorStop(0, 'rgba(255,190,140,0)');
  bloom.addColorStop(0.55, theme.glow);
  bloom.addColorStop(1, 'rgba(255,180,140,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, horizon - 110 * k, W, 200 * k);
}

/* ---------- screen-space snow, used everywhere ---------- */
const SNOWFLAKES = (() => {
  const rng = mulberry32(8088), arr = [];
  for (let i = 0; i < 75; i++) {
    const z = 0.35 + rng() * 0.9;
    arr.push({ u: rng(), v: rng(), z, ph: rng() * TAU, wob: 0.6 + rng() * 1.6, fall: 26 + z * 46, wind: 12 + z * 26 });
  }
  return arr;
})();

function drawSnowfall(t, intensity = 1, alphaMul = 1) {
  const count = Math.floor(SNOWFLAKES.length * intensity);
  for (let i = 0; i < count; i++) {
    const f = SNOWFLAKES[i];
    const pad = 30;
    const speed = f.fall * (H / 720 + 0.3);
    const y = ((f.v * (H + pad * 2) + t * speed) % (H + pad * 2)) - pad;
    const x = (((f.u * (W + pad * 2) + t * f.wind + Math.sin(t * f.wob + f.ph) * 26 * f.z) % (W + pad * 2)) + (W + pad * 2)) % (W + pad * 2) - pad;
    const size = (1.0 + f.z * 2.6) * (H / 720 + 0.25);
    ctx.globalAlpha = (0.20 + f.z * 0.36) * alphaMul;
    ctx.fillStyle = '#f4fbff';
    ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.fill();
    if (f.z > 1.05) {
      ctx.globalAlpha = 0.24 * alphaMul;
      ctx.beginPath(); ctx.arc(x - size * 0.7, y + size * 0.4, size * 0.5, 0, TAU); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawScreenVignette() {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.32, W * 0.5, H * 0.5, Math.max(W, H) * 0.74);
  g.addColorStop(0, 'rgba(3,10,24,0)');
  g.addColorStop(0.72, 'rgba(3,10,24,.18)');
  g.addColorStop(1, 'rgba(3,10,24,.5)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const top = ctx.createLinearGradient(0, 0, 0, 130);
  top.addColorStop(0, 'rgba(3,10,24,.28)');
  top.addColorStop(1, 'rgba(3,10,24,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, 130);
}
