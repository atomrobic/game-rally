/* ---------------- particles, floating texts, camera & scene composition ---------------- */
const FX = { parts: [], texts: [], sprayAcc: 0 };
const cam = { x: 0, y: 0, zoom: 1, look: 0, anchor: 0.4, shake: 0, sx: 0, sy: 0, init: false };
const FONT_ROUND = '"Arial Rounded MT Bold","Trebuchet MS","Segoe UI",sans-serif';
const CONFETTI_COLS = ['#ffd23f', '#ff7b55', '#25cdbd', '#7ef4e8', '#ff9bd2', '#ffffff', '#b79bff'];

function fxClear() {
  FX.parts.length = 0;
  FX.texts.length = 0;
  FX.sprayAcc = 0;
}

function addParticle(p) {
  if (FX.parts.length > 460) FX.parts.splice(0, FX.parts.length - 420);
  if (p.life === undefined) p.life = 0.6;
  p.max = p.life;
  if (p.g === undefined) p.g = 0;
  if (p.drag === undefined) p.drag = 0;
  if (p.rot === undefined) p.rot = 0;
  if (p.vr === undefined) p.vr = 0;
  if (p.alpha === undefined) p.alpha = 1;
  if (p.size === undefined) p.size = 4;
  FX.parts.push(p);
  return p;
}

function addFloatText(x, y, text, color = '#ffffff', size = 20, life = 1.25) {
  FX.texts.push({ x, y, text, color, size, life, max: life, vy: -46, pop: 0 });
  if (FX.texts.length > 10) FX.texts.shift();
}

function fxUpdate(dt) {
  const parts = FX.parts;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy += p.g * dt;
    if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
    if (p.kind === 'confetti') {
      const age = p.max - p.life;
      p.vx += Math.sin(age * 6.5 + p.sway) * 110 * dt;
      p.vx *= Math.exp(-0.6 * dt);
      if (p.vy > 210) p.vy = 210;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
  const texts = FX.texts;
  for (let i = texts.length - 1; i >= 0; i--) {
    const ft = texts[i];
    ft.life -= dt;
    if (ft.life <= 0) { texts.splice(i, 1); continue; }
    ft.y += ft.vy * dt;
    ft.vy *= Math.exp(-1.3 * dt);
    ft.pop = Math.min(1, ft.pop + dt * 8);
  }
}

function fxDraw(c) {
  const parts = FX.parts;
  // soft layer first
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const u = clamp(p.life / p.max, 0, 1);
    if (p.kind === 'puff') {
      c.globalAlpha = p.alpha * Math.pow(u, 0.8);
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x, p.y, p.size * (1 + (1 - u) * 1.5), 0, TAU);
      c.fill();
    } else if (p.kind === 'snow') {
      c.globalAlpha = p.alpha * u;
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x, p.y, p.size * (0.6 + 0.4 * u), 0, TAU);
      c.fill();
    } else if (p.kind === 'confetti') {
      c.save();
      c.globalAlpha = clamp(u * 3.2, 0, 1) * p.alpha;
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.rot * 1.7 + p.sway)));
      c.fillStyle = p.col;
      c.fillRect(-p.size * 0.62, -p.size * 0.36, p.size * 1.24, p.size * 0.72);
      c.restore();
    } else if (p.kind === 'shard') {
      c.save();
      c.globalAlpha = Math.min(1, u * 2.4) * p.alpha;
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.col;
      c.beginPath();
      c.moveTo(0, -p.size); c.lineTo(p.size * 0.46, p.size * 0.7); c.lineTo(-p.size * 0.42, p.size * 0.5);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)';
      c.beginPath(); c.moveTo(0, -p.size); c.lineTo(p.size * 0.16, p.size * 0.3); c.lineTo(-p.size * 0.1, p.size * 0.2); c.closePath(); c.fill();
      c.restore();
    } else if (p.kind === 'wood') {
      c.save();
      c.globalAlpha = clamp(u * 3, 0, 1) * p.alpha;
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.col;
      roundRectPath(c, -p.size, -p.size * 0.32, p.size * 2, p.size * 0.64, p.size * 0.2);
      c.fill();
      c.restore();
    } else if (p.kind === 'ring') {
      const rad = p.size + (1 - u) * p.grow;
      c.save();
      c.globalAlpha = p.alpha * u * u;
      c.strokeStyle = p.col;
      c.lineWidth = (p.lineWidth || 2) * (0.5 + 0.5 * u);
      c.beginPath();
      c.ellipse(p.x, p.y, rad, rad * 0.55, 0, 0, TAU);
      c.stroke();
      c.restore();
    }
  }
  // bright / additive layer
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const u = clamp(p.life / p.max, 0, 1);
    if (p.kind === 'spark') {
      c.globalAlpha = clamp(u * 1.6, 0, 1) * p.alpha;
      c.strokeStyle = p.col;
      c.lineWidth = p.size * (0.4 + 0.6 * u);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028);
      c.stroke();
      if (p.size > 1.6) {
        c.fillStyle = p.col;
        c.beginPath(); c.arc(p.x, p.y, p.size * 0.55, 0, TAU); c.fill();
      }
    } else if (p.kind === 'star') {
      drawSparkle(c, p.x, p.y, p.size * (0.6 + 0.4 * Math.sin((1 - u) * PI)) * (0.7 + 0.5 * u), u * p.alpha, p.col);
    }
  }
  c.restore();
  c.globalAlpha = 1;
}

function fxDrawTexts(c) {
  const texts = FX.texts;
  for (let i = 0; i < texts.length; i++) {
    const ft = texts[i];
    const u = clamp(ft.life / ft.max, 0, 1);
    const a = clamp(u * 2.6, 0, 1);
    const pop = 0.72 + 0.28 * easeOut(ft.pop);
    c.save();
    c.translate(ft.x, ft.y);
    c.scale(pop, pop);
    c.globalAlpha = a;
    c.font = '900 ' + ft.size + 'px ' + FONT_ROUND;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = Math.max(3, ft.size * 0.24);
    c.strokeStyle = 'rgba(6,18,38,.86)';
    c.strokeText(ft.text, 0, 0);
    c.fillStyle = ft.color;
    c.fillText(ft.text, 0, 0);
    c.restore();
  }
}

/* ---------- particle spawners ---------- */
function spawnSnowSpray(bike, dt, intensity = 1) {
  const wh = bike.rWheel.contact ? bike.rWheel : (bike.fWheel.contact ? bike.fWheel : null);
  if (!wh) return;
  const speed = Math.hypot(bike.vx, bike.vy);
  if (speed < 80) return;
  const rate = (speed / 58) * intensity;
  FX.sprayAcc += dt * rate;
  let guard = 0;
  while (FX.sprayAcc >= 1 && guard++ < 6) {
    FX.sprayAcc -= 1;
    if (FX.parts.length > 380) { FX.sprayAcc = 0; break; }
    if (wh.mat === 'ice') {
      addParticle({
        kind: 'spark', x: wh.x + rand(-8, 8), y: wh.y + 16 + rand(-3, 3),
        vx: -bike.vx * rand(0.12, 0.3) + rand(-40, 20), vy: -rand(40, 150), g: 380,
        life: rand(0.22, 0.46), size: rand(1.1, 2.2), col: Math.random() < 0.5 ? '#d9f7ff' : '#9fe6ff'
      });
    } else {
      addParticle({
        kind: 'puff', x: wh.x - 8 + rand(-6, 10), y: wh.y + 16 + rand(-4, 3),
        vx: -bike.vx * rand(0.1, 0.26) + rand(-35, 15), vy: -rand(25, 110), g: -30, drag: 1.8,
        life: rand(0.34, 0.68), size: rand(3.6, 8.5), col: Math.random() < 0.55 ? '#f2faff' : '#cfe6f8', alpha: rand(0.45, 0.82)
      });
      if (Math.random() < 0.32) {
        addParticle({
          kind: 'snow', x: wh.x + rand(-10, 10), y: wh.y + 15,
          vx: -bike.vx * rand(0.2, 0.42), vy: -rand(60, 190), g: 620,
          life: rand(0.28, 0.52), size: rand(1.4, 3), col: '#ffffff', alpha: 0.9
        });
      }
    }
  }
}

function spawnLandPuff(bike, impact) {
  const power = clamp(impact / 900, 0.25, 1.6);
  for (const wh of [bike.rWheel, bike.fWheel]) {
    if (!wh.contact) continue;
    const n = Math.round(4 + power * 6);
    for (let i = 0; i < n; i++) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      addParticle({
        kind: 'puff', x: wh.x + rand(-12, 12), y: wh.y + 15 + rand(-3, 2),
        vx: dir * rand(30, 130) * power - bike.vx * 0.1, vy: -rand(20, 95) * power, g: -20, drag: 2.2,
        life: rand(0.35, 0.75), size: rand(4, 9.5) * power + 0.5,
        col: Math.random() < 0.6 ? '#f6fcff' : '#cfe7fa', alpha: rand(0.5, 0.85)
      });
    }
    addParticle({
      kind: 'ring', x: wh.x, y: wh.y + 16, vx: 0, vy: 0, life: 0.34, size: 8, grow: 70 * power,
      col: '#e8f7ff', alpha: 0.5 * power, lineWidth: 2.2
    });
    for (let i = 0; i < 3; i++) {
      addParticle({
        kind: 'snow', x: wh.x + rand(-8, 8), y: wh.y + 15, vx: rand(-90, 90), vy: -rand(80, 200) * power,
        g: 620, life: rand(0.3, 0.55), size: rand(1.4, 2.8), col: '#ffffff'
      });
    }
  }
}

function spawnFlipSparkles(bike) {
  for (let i = 0; i < 12; i++) {
    const a = rand(0, TAU), sp = rand(90, 260);
    addParticle({
      kind: 'star', x: bike.x + rand(-30, 30), y: bike.y + rand(-30, 20),
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, g: 140, drag: 1.5,
      life: rand(0.45, 0.8), size: rand(4, 8),
      col: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#ffe27a' : '#7ef4e8'), rot: rand(0, TAU), vr: rand(-7, 7), alpha: 1
    });
  }
  addParticle({ kind: 'ring', x: bike.x, y: bike.y - 10, life: 0.42, size: 18, grow: 150, col: '#ffe27a', alpha: 0.7, lineWidth: 3 });
}

function spawnCheckpointBurst(bike) {
  for (let i = 0; i < 10; i++) {
    const a = rand(-PI, 0), sp = rand(80, 220);
    addParticle({
      kind: 'star', x: bike.x + rand(-16, 16), y: bike.y - rand(10, 40),
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 120, drag: 1.6,
      life: rand(0.45, 0.8), size: rand(3.5, 6.5), col: i % 2 ? '#7ef4e8' : '#ffffff', alpha: 1
    });
  }
  addParticle({ kind: 'ring', x: bike.x, y: bike.y - 10, life: 0.4, size: 16, grow: 130, col: '#7ef4e8', alpha: 0.6, lineWidth: 2.6 });
}

function spawnCrashBurst(bike, kind) {
  const x = bike.x, y = bike.y - 16;
  for (let i = 0; i < 16; i++) {
    const a = rand(-PI, 0.2), sp = rand(60, 260);
    addParticle({
      kind: 'puff', x: x + rand(-26, 26), y: y + rand(-16, 18),
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, g: -10, drag: 2, life: rand(0.45, 0.9),
      size: rand(5, 12), col: Math.random() < 0.6 ? '#f6fcff' : '#d6e9fa', alpha: rand(0.55, 0.9)
    });
  }
  for (let i = 0; i < 14; i++) {
    const a = rand(-PI, 0), sp = rand(130, 420);
    addParticle({
      kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 640,
      life: rand(0.3, 0.62), size: rand(1.4, 2.6), col: i % 2 ? '#ffd23f' : '#ff8c52'
    });
  }
  for (let i = 0; i < 6; i++) {
    addParticle({
      kind: 'star', x: x + rand(-26, 26), y: y + rand(-20, 14), vx: rand(-160, 160), vy: rand(-220, -40),
      g: 420, life: rand(0.5, 0.85), size: rand(4, 7), col: '#ffd66b', rot: rand(0, TAU), vr: rand(-6, 6), alpha: 1
    });
  }
  addParticle({ kind: 'ring', x, y, life: 0.4, size: 10, grow: 150, col: '#ffd28a', alpha: 0.55, lineWidth: 3 });
  if (kind === 'icicle') {
    for (let i = 0; i < 10; i++) {
      addParticle({
        kind: 'shard', x: x + rand(-20, 20), y: y + rand(-30, 10), vx: rand(-180, 180), vy: rand(-300, -40),
        g: 1100, life: rand(0.45, 0.85), size: rand(4, 8), col: i % 3 ? '#d8f3ff' : '#8ed8ff',
        rot: rand(0, TAU), vr: rand(-9, 9), alpha: 1
      });
    }
  }
}

function spawnIcicleShatter(x, groundY) {
  const gy = groundY - 4;
  for (let i = 0; i < 16; i++) {
    addParticle({
      kind: 'shard', x: x + rand(-22, 22), y: gy + rand(-8, 2), vx: rand(-190, 190), vy: -rand(120, 420),
      g: 1100, drag: 0.3, life: rand(0.5, 0.95), size: rand(4, 9), col: i % 3 ? '#d8f3ff' : '#8ed8ff',
      rot: rand(0, TAU), vr: rand(-9, 9), alpha: 1
    });
  }
  for (let i = 0; i < 12; i++) {
    addParticle({
      kind: 'puff', x: x + rand(-24, 24), y: gy + rand(-10, 2), vx: rand(-110, 110), vy: -rand(20, 110),
      g: -10, drag: 2, life: rand(0.4, 0.8), size: rand(5, 11), col: '#f4fbff', alpha: 0.7
    });
  }
  addParticle({ kind: 'ring', x, y: gy - 6, life: 0.38, size: 10, grow: 120, col: '#bff0ff', alpha: 0.65, lineWidth: 2.6 });
  for (let i = 0; i < 6; i++) {
    addParticle({
      kind: 'spark', x: x + rand(-18, 18), y: gy - rand(10, 50), vx: rand(-150, 150), vy: -rand(90, 280),
      g: 700, life: rand(0.3, 0.55), size: 2, col: '#ffffff'
    });
  }
}

function spawnConfetti(x, y, n = 10, spread = 150) {
  for (let i = 0; i < n; i++) {
    addParticle({
      kind: 'confetti', x: x + rand(-spread, spread), y: y + rand(-30, 10), vx: rand(-140, 140), vy: rand(-260, -40),
      g: 420, drag: 0.5, life: rand(1.6, 2.8), size: rand(3.5, 7), col: pick(CONFETTI_COLS),
      rot: rand(0, TAU), vr: rand(-9, 9), sway: rand(0, TAU), alpha: 1
    });
  }
}

/* ---------- camera ---------- */
function cameraZoomFor() {
  return clamp(Math.min(W / 1120, H / 540), 0.56, 1.22);
}

function resetCameraState() {
  cam.init = false; cam.shake = 0; cam.sx = 0; cam.sy = 0; cam.look = 0;
}

function updateCamera(camera, bike, level, dt, opts = {}) {
  camera.zoom = cameraZoomFor();
  camera.anchor = opts.anchor !== undefined ? opts.anchor : 0.42;
  const vw = W / camera.zoom, vh = H / camera.zoom;
  const lookMul = opts.lookMul !== undefined ? opts.lookMul : 0.9;
  const targetLook = clamp(bike.vx * 0.11, -95, 150) * lookMul;
  const tx = bike.x + camera.look + (0.5 - camera.anchor) * vw;
  const ty = bike.y - 0.085 * vh + clamp(bike.vy * 0.035, -30, 60);
  if (!camera.init) {
    camera.x = tx; camera.y = ty; camera.look = targetLook; camera.init = true;
  } else {
    dt = Math.min(dt, 0.05);
    camera.look = damp(camera.look, targetLook, 2.4, dt);
    const kx = 1 - Math.exp(-5.2 * dt), ky = 1 - Math.exp(-4.8 * dt);
    camera.x += (tx - camera.x) * kx;
    camera.y += (ty - camera.y) * ky;
  }
  if (camera.shake > 0) {
    camera.shake *= Math.exp(-6.5 * dt);
    if (camera.shake < 0.002) camera.shake = 0;
    camera.sx = (Math.random() * 2 - 1) * camera.shake * 18;
    camera.sy = (Math.random() * 2 - 1) * camera.shake * 13;
  } else {
    camera.sx = 0; camera.sy = 0;
  }
}

/* ---------- world + full scene ---------- */
function drawBikeShadow(c, level, bike) {
  const gy = level.terrainYAt(bike.x);
  if (gy === null) return;
  const h = gy - (bike.y + BIKE.restHeight - 2);
  if (h < -34 || h > 280) return;
  const k = clamp(1 - h / 280, 0.2, 1);
  c.save();
  c.fillStyle = 'rgba(4,12,28,' + (0.28 * k).toFixed(3) + ')';
  c.beginPath();
  c.ellipse(bike.x, gy + 1, 58 * (0.55 + 0.45 * k), 8 * (0.55 + 0.45 * k), 0, 0, TAU);
  c.fill();
  c.restore();
}

function drawWorld(c, level, bike, view, t, opts) {
  const theme = THEMES[level.spec.theme % THEMES.length];
  const sc = level.scenery;

  drawGapBackdrops(c, level, view, t, theme);

  // scenery standing behind the track
  for (let i = 0; i < sc.trees.length; i++) {
    const tr = sc.trees[i];
    if (tr.x < view.left - 130 || tr.x > view.right + 130) continue;
    drawPine(c, tr.x, tr.baseY, tr.scale, tr.seed, tr.decorated, t, tr.tint);
  }
  for (let i = 0; i < sc.cabins.length; i++) {
    const cb = sc.cabins[i];
    if (cb.x + 160 < view.left || cb.x - 160 > view.right) continue;
    drawCabin(c, cb.x, cb.baseY, cb.scale, cb.seed, cb.flip, t);
  }
  for (let i = 0; i < sc.lanterns.length; i++) {
    const l = sc.lanterns[i];
    if (l.x < view.left - 80 || l.x > view.right + 80) continue;
    drawLanternPost(c, l.x, l.baseY, l.scale, l.seed, t);
  }

  drawTerrain(c, level, view, t, theme);
  drawBridges(c, level, view, t);

  for (let i = 0; i < sc.flags.length; i++) {
    const f = sc.flags[i];
    if (f.x < view.left - 40 || f.x > view.right + 40) continue;
    drawTrackFlag(c, f.x, f.y, f.kind, t, i);
  }

  for (const ic of level.icicles) {
    if (ic.x < view.left - 160 || ic.x > view.right + 160) continue;
    drawIcicleHanger(c, ic, t);
  }

  drawStartFinishGate(c, level.startX + 14, level.startY, 'start', t);
  drawStartFinishGate(c, level.finishX + 22, level.finishY, 'finish', t);

  const cpIdx = opts.cpIdx || 0;
  for (const cp of level.checkpoints) {
    if (cp.num === 0) continue;
    if (cp.x < view.left - 80 || cp.x > view.right + 80) continue;
    drawCheckpointPole(c, cp, t, cp.num <= cpIdx);
  }

  drawIcicleParts(c, level, view, t);
  drawColorBulbs(c, level, view, t);

  if (opts.santa && opts.santa.active) drawSanta(c, opts.santa, t);
  if (opts.iceBalls && opts.iceBalls.length) drawIceBalls(c, opts.iceBalls, t);

  const rivals = opts.rivals;
  if (rivals && rivals.length) {
    for (let i = 0; i < rivals.length; i++) {
      const r = rivals[i];
      if (r.bike.x < view.left - 120 || r.bike.x > view.right + 120) continue;
      drawBikeShadow(c, level, r.bike);
      drawBikeWorld(c, r.bike, t, { styleId: r.styleId, isRival: true });
      drawRivalTag(c, r);
    }
  }

  drawBikeShadow(c, level, bike);

  fxDraw(c);
  drawBikeWorld(c, bike, t);
  fxDrawTexts(c);
}

function drawRivalTag(c, r) {
  const b = r.bike;
  const x = b.x, y = b.y - 84;
  c.save();
  c.font = '800 11px system-ui,-apple-system,Segoe UI,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = 28, h = 17;
  c.fillStyle = 'rgba(6,16,34,0.82)';
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, 6);
  c.fill();
  c.strokeStyle = r.color;
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#ffffff';
  c.fillText(r.tag, x, y + 0.5);
  c.restore();
}

function drawColorBulbs(c, level, view, t) {
  const bulbs = level.bulbs;
  if (!bulbs || !bulbs.length) return;
  for (let i = 0; i < bulbs.length; i++) {
    const bl = bulbs[i];
    if (bl.collected) continue;
    if (bl.x < view.left - 60 || bl.x > view.right + 60) continue;
    const by = bl.baseY + Math.sin(t * 3.8 + bl.phase) * 6;
    bl.y = by;
    const hue = Math.round((t * 160 + i * 90) % 360);
    const hue2 = (hue + 110) % 360;

    c.save();
    c.translate(bl.x, by);

    // rainbow outer glow
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 34);
    g.addColorStop(0, 'hsla(' + hue + ',95%,65%,0.65)');
    g.addColorStop(0.5, 'hsla(' + hue2 + ',95%,60%,0.25)');
    g.addColorStop(1, 'hsla(' + hue2 + ',95%,55%,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.fill();

    // bulb screw cap
    c.fillStyle = '#d7e2f0';
    c.strokeStyle = '#1b1f27';
    c.lineWidth = 1.4;
    c.beginPath();
    c.roundRect(-5, -17, 10, 7, 2);
    c.fill();
    c.stroke();

    // glowing colourful glass dome
    const dome = c.createRadialGradient(-3, -2, 1, 0, 1, 13);
    dome.addColorStop(0, '#ffffff');
    dome.addColorStop(0.45, 'hsl(' + hue + ',95%,62%)');
    dome.addColorStop(1, 'hsl(' + hue2 + ',92%,48%)');
    c.fillStyle = dome;
    c.beginPath();
    c.arc(0, 1, 12, 0, TAU);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.stroke();

    c.restore();
  }
}

function drawSanta(c, santa, t) {
  c.save();
  c.translate(santa.x, santa.y);
  if (santa.dir < 0) c.scale(-1, 1);

  // magical sleigh glow
  const glow = c.createRadialGradient(-10, 0, 6, -10, 0, 72);
  glow.addColorStop(0, 'rgba(255,220,130,.28)');
  glow.addColorStop(0.6, 'rgba(130,225,255,.12)');
  glow.addColorStop(1, 'rgba(130,225,255,0)');
  c.fillStyle = glow;
  c.beginPath(); c.arc(-10, 0, 72, 0, TAU); c.fill();

  // gold runners
  c.strokeStyle = '#ffd15c';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-36, 16);
  c.lineTo(22, 16);
  c.quadraticCurveTo(32, 16, 34, 6);
  c.stroke();
  c.beginPath();
  c.moveTo(-22, 16); c.lineTo(-20, 8);
  c.moveTo(8, 16); c.lineTo(10, 8);
  c.stroke();

  // sleigh body
  c.fillStyle = '#c81e2b';
  c.strokeStyle = '#ffd15c';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-34, 8);
  c.lineTo(18, 8);
  c.quadraticCurveTo(26, 4, 24, -10);
  c.lineTo(10, -8);
  c.quadraticCurveTo(-4, -2, -18, -14);
  c.lineTo(-36, -14);
  c.closePath();
  c.fill();
  c.stroke();

  // Santa torso + head + beard + hat
  c.fillStyle = '#d92634';
  c.beginPath(); c.arc(-8, -16, 11, 0, TAU); c.fill();
  c.fillStyle = '#ffdfc4';
  c.beginPath(); c.arc(-5, -28, 7, 0, TAU); c.fill();
  // beard
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(-2, -25, 6.5, 0, Math.PI); c.fill();
  // hat
  c.fillStyle = '#d92634';
  c.beginPath();
  c.moveTo(-12, -31); c.lineTo(2, -31); c.lineTo(-9, -42); c.closePath(); c.fill();
  c.fillStyle = '#ffffff';
  c.fillRect(-13, -33, 16, 4);
  c.beginPath(); c.arc(-10, -42, 3, 0, TAU); c.fill();

  // reindeer ahead of sleigh
  const bob = Math.sin(t * 10) * 2.5;
  c.strokeStyle = 'rgba(255,220,140,.65)';
  c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(22, -2); c.lineTo(48, -6 + bob); c.stroke();

  c.save();
  c.translate(58, -4 + bob);
  c.fillStyle = '#8b5a36';
  c.beginPath(); c.ellipse(0, 0, 14, 7, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(13, -8, 5.5, 0, TAU); c.fill();
  // red nose
  c.fillStyle = '#ff384c';
  c.beginPath(); c.arc(18.5, -8, 2.5, 0, TAU); c.fill();
  // antlers
  c.strokeStyle = '#d7b28a';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(11, -13); c.lineTo(8, -21);
  c.moveTo(13, -13); c.lineTo(15, -21);
  c.stroke();
  c.restore();

  c.restore();
}

function drawIceBalls(c, iceBalls, t) {
  for (let i = 0; i < iceBalls.length; i++) {
    const b = iceBalls[i];
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.rot);

    // icy outer glow
    const g = c.createRadialGradient(0, 0, 2, 0, 0, b.r * 2.1);
    g.addColorStop(0, 'rgba(190,245,255,.55)');
    g.addColorStop(0.55, 'rgba(90,210,255,.22)');
    g.addColorStop(1, 'rgba(90,210,255,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, b.r * 2.1, 0, TAU); c.fill();

    // crystal ball body
    const core = c.createRadialGradient(-b.r * 0.3, -b.r * 0.3, 1, 0, 0, b.r);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.5, '#b6f2ff');
    core.addColorStop(1, '#3ec4f0');
    c.fillStyle = core;
    c.beginPath(); c.arc(0, 0, b.r, 0, TAU); c.fill();
    c.strokeStyle = '#e8fbff';
    c.lineWidth = 1.5;
    c.stroke();

    // small frost spikes
    c.fillStyle = 'rgba(235,252,255,.85)';
    for (let k = 0; k < 4; k++) {
      const a = k * (Math.PI / 2);
      c.save();
      c.rotate(a);
      c.beginPath();
      c.moveTo(b.r - 2, -2.2);
      c.lineTo(b.r + 5, 0);
      c.lineTo(b.r - 2, 2.2);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.restore();
  }
}

function drawScene(t, opts) {
  const level = opts.level, bike = opts.bike;
  const theme = THEMES[level.spec.theme % THEMES.length];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  const zoom = cam.zoom || cameraZoomFor();
  const vw = W / zoom, vh = H / zoom;
  const horizon = H * 0.46 + clamp((cam.y - level.startY) * 0.055 * zoom, -H * 0.1, H * 0.1);
  drawBackdrop(t, cam.x - level.startX, horizon, theme);

  ctx.save();
  ctx.translate(W / 2 + cam.sx, H / 2 + cam.sy);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  const view = {
    left: cam.x - vw / 2 - 90, right: cam.x + vw / 2 + 90,
    top: cam.y - vh / 2 - 130, bottom: cam.y + vh / 2 + 150
  };
  drawWorld(ctx, level, bike, view, t, opts);
  ctx.restore();

  drawSnowfall(t, opts.attract ? 0.82 : 1, 1);
  drawScreenVignette();

  const fade = opts.fade || 0;
  if (fade > 0.002) {
    ctx.fillStyle = 'rgba(4,12,27,' + clamp(fade, 0, 1).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

/* ---------- level-select card thumbnails (self-contained 480x270 art) ---------- */
function drawLevelThumb(cv, spec) {
  const c = cv.getContext('2d');
  const CW = cv.width = 480, CH = cv.height = 270;
  const theme = THEMES[spec.theme % THEMES.length];
  const rng = mulberry32((spec.seed || 1) * 131 + 7);

  // sky
  const sky = c.createLinearGradient(0, 0, 0, CH);
  sky.addColorStop(0, theme.sky[0]); sky.addColorStop(0.3, theme.sky[1]);
  sky.addColorStop(0.6, theme.sky[2]); sky.addColorStop(0.82, theme.sky[3]); sky.addColorStop(1, theme.sky[4]);
  c.fillStyle = sky; c.fillRect(0, 0, CW, CH);

  // stars
  for (let i = 0; i < 46; i++) {
    c.globalAlpha = 0.3 + rng() * 0.6;
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(rng() * CW, rng() * CH * 0.45, 0.5 + rng() * 1.1, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;

  // moon
  const moonPx = CW * (0.5 + (theme.moonX - 0.5) * 0.72), moonPy = CH * (0.16 + theme.moonY * 0.5);
  const mg = c.createRadialGradient(moonPx, moonPy, 0, moonPx, moonPy, 48);
  mg.addColorStop(0, rgba(theme.moon, 0.5)); mg.addColorStop(0.35, rgba(theme.moon, 0.16)); mg.addColorStop(1, rgba(theme.moon, 0));
  c.fillStyle = mg; c.beginPath(); c.arc(moonPx, moonPy, 48, 0, TAU); c.fill();
  c.fillStyle = theme.moon; c.beginPath(); c.arc(moonPx, moonPy, 14, 0, TAU); c.fill();
  c.fillStyle = rgba(theme.moon, 0.5);
  c.beginPath(); c.arc(moonPx + 5, moonPy - 3, 3.2, 0, TAU); c.arc(moonPx - 4.5, moonPy + 4, 2.3, 0, TAU); c.arc(moonPx - 3, moonPy - 6, 1.6, 0, TAU); c.fill();

  // aurora ribbons
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let r = 0; r < 3; r++) {
    const col = theme.aurora[r % theme.aurora.length];
    const baseY = CH * (0.22 + r * 0.075);
    const grad = c.createLinearGradient(0, baseY - 52, 0, baseY + 44);
    grad.addColorStop(0, rgba(col, 0));
    grad.addColorStop(0.42, rgba(col, 0.26 * theme.auroraAlpha));
    grad.addColorStop(1, rgba(col, 0));
    c.fillStyle = grad;
    c.beginPath();
    const ridge = (x) => baseY + Math.sin(x * 0.013 + r * 1.7 + spec.seed) * 20 + Math.sin(x * 0.031 + r * 0.9) * 8;
    for (let x = -10; x <= CW + 10; x += 12) { const y = ridge(x); if (x === -10) c.moveTo(x, y - 30); else c.lineTo(x, y - 30); }
    for (let x = CW + 10; x >= -10; x -= 12) { c.lineTo(x, ridge(x) + 34 + Math.sin(x * 0.05 + r) * 9); }
    c.closePath(); c.fill();
  }
  c.restore();

  // mountain ridges
  const ridgeCols = [theme.far, theme.mid, theme.near];
  const snowCols = [theme.farSnow, theme.midSnow, theme.farSnow];
  for (let L = 0; L < 3; L++) {
    const base = CH * (0.54 + L * 0.075);
    const pts = [];
    for (let x = 0; x <= CW; x += 16) {
      const y = base - (8 + L * 8) - Math.sin(x * 0.015 + L * 2 + spec.seed) * (15 + L * 5)
        - Math.abs(Math.sin(x * 0.043 + L * 1.3 + spec.seed * 0.7)) * (26 - L * 5);
      pts.push({ x, y });
    }
    c.beginPath(); c.moveTo(0, CH);
    c.lineTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.lineTo(CW, CH); c.closePath(); c.fillStyle = ridgeCols[L]; c.fill();
    // sunlit snow edges
    c.strokeStyle = rgba(snowCols[L], 0.55); c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.stroke();
  }
  // low haze
  const haze = c.createLinearGradient(0, CH * 0.52, 0, CH);
  haze.addColorStop(0, rgba(theme.horizon, 0.22)); haze.addColorStop(1, 'rgba(8,22,44,.0)');
  c.fillStyle = haze; c.fillRect(0, CH * 0.52, CW, CH * 0.48);

  // build geometry for an authentic terrain slice
  let level = null;
  try { level = buildLevel(spec); } catch (err) { level = null; }
  if (!level) return;

  const firstRamp = level.features.find(f => f.kind === 'ramp');
  const x0 = firstRamp ? firstRamp.x0 - 470 : level.startX + 120;
  const Ww = 2100, x1 = x0 + Ww, N = 150;
  const pts = [];
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i <= N; i++) {
    const wx = x0 + (i / N) * Ww;
    let wy = level.terrainYAt(wx);
    // roads are flat in the preview screenshot: fill gaps with nothing
    pts.push({ x: (i / N) * CW, wx, wy });
    if (wy !== null) { if (wy < mn) mn = wy; if (wy > mx) mx = wy; }
  }
  if (!isFinite(mn)) { mn = 0; mx = 100; }
  // keep the range readable even if the slice crosses a huge descent
  if (mx - mn > 330) { mn = mn + (mx - mn - 330) * 0.3; mx = mn + 330; }
  const sy = (CW / Ww) * 1.5;
  const anchorScreenY = CH * 0.80 - ((mn + mx) / 2) * sy;
  const toY = (wy) => anchorScreenY + clamp(wy, mn - 80, mx + 120) * sy;
  const mapX = (wx) => (wx - x0) / Ww * CW;

  // dark canyon cut-outs for gaps in view
  for (const g of level.gaps) {
    if (g.x1 < x0 || g.x0 > x1) continue;
    const gx0 = Math.max(0, mapX(g.x0)), gx1 = Math.min(CW, mapX(g.x1));
    const yA = toY(g.y0), yB = toY(g.y1);
    const gyTop = Math.min(yA, yB) - 4;
    const edgeT = (u) => lerp(yA, yB, u) + 22 * Math.pow(Math.sin(u * PI), 0.8);
    const grad = c.createLinearGradient(0, gyTop, 0, CH);
    grad.addColorStop(0, '#5c6fa2'); grad.addColorStop(0.16, '#33578a'); grad.addColorStop(0.42, '#18365e'); grad.addColorStop(1, '#081a33');
    c.beginPath();
    c.moveTo(Math.max(-4, gx0 - 4), edgeT((Math.max(-4, gx0 - 4) - gx0) / Math.max(1e-3, gx1 - gx0)));
    for (let k = 0; k <= 16; k++) {
      const px = clamp(gx0 + (gx1 - gx0) * (k / 16), -4, CW + 4);
      c.lineTo(px, edgeT(clamp((px - gx0) / Math.max(1e-3, gx1 - gx0), 0, 1)));
    }
    c.lineTo(CW + 4, CH); c.lineTo(-4, CH); c.closePath();
    c.fillStyle = grad; c.fill();
    // warm haze at the gorge mouth
    const mist = c.createLinearGradient(0, gyTop, 0, gyTop + 58);
    mist.addColorStop(0, 'rgba(255,180,140,.5)'); mist.addColorStop(1, 'rgba(255,180,140,0)');
    c.fillStyle = mist;
    c.beginPath(); c.moveTo(Math.max(-4, gx0 - 4), edgeT(0));
    for (let k = 0; k <= 16; k++) { const px = clamp(gx0 + (gx1 - gx0) * (k / 16), -4, CW + 4); c.lineTo(px, edgeT(clamp((px - gx0) / Math.max(1e-3, gx1 - gx0), 0, 1)) + 52); }
    c.lineTo(CW + 4, gyTop); c.lineTo(-4, gyTop); c.closePath(); c.fill();
  }

  // terrain body + snow cap (broken at gaps)
  let seg = [];
  const flush = () => {
    if (seg.length > 1) {
      c.beginPath();
      c.moveTo(seg[0].x, toY(seg[0].wy));
      for (let k = 1; k < seg.length; k++) c.lineTo(seg[k].x, toY(seg[k].wy));
      c.lineTo(seg[seg.length - 1].x, CH); c.lineTo(seg[0].x, CH); c.closePath();
      const rg = c.createLinearGradient(0, CH * 0.58, 0, CH);
      rg.addColorStop(0, theme.rockTop); rg.addColorStop(0.5, theme.rockMid); rg.addColorStop(1, theme.rockLow);
      c.fillStyle = rg; c.fill();
      // rock facet hints
      c.save(); c.clip();
      c.strokeStyle = theme.rockLine; c.lineWidth = 1.6;
      for (let k = 0; k < 10; k++) {
        const fx = (k * 61 + spec.seed * 13) % CW, fy = CH * 0.78 + ((k * 37) % 60);
        c.beginPath(); c.moveTo(fx, fy - 14); c.lineTo(fx + 16, fy); c.lineTo(fx + 6, fy + 14); c.stroke();
      }
      c.restore();
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(seg[0].x, toY(seg[0].wy));
      for (let k = 1; k < seg.length; k++) c.lineTo(seg[k].x, toY(seg[k].wy));
      c.strokeStyle = 'rgba(96,140,184,.85)'; c.lineWidth = 13; c.stroke();
      c.strokeStyle = '#d5e8f8'; c.lineWidth = 10.5; c.stroke();
      c.strokeStyle = theme.snow; c.lineWidth = 7.5; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 2.3; c.stroke();
    }
    seg = [];
  };
  for (const p of pts) { if (p.wy === null) flush(); else seg.push(p); }
  flush();

  // bridges
  for (const br of level.bridges) {
    if (br.x1 < x0 || br.x0 > x1) continue;
    const ax = mapX(br.x0), bx = mapX(br.x1), ay = toY(br.y0), by = toY(br.y1);
    const span = bx - ax;
    // rope handrail
    c.strokeStyle = '#d8bd92'; c.lineWidth = 1.6; c.beginPath();
    c.moveTo(ax, ay - 26); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 16, bx, by - 26); c.stroke();
    for (const px of [ax, bx]) {
      c.strokeStyle = '#6e4c3f'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(px, px === ax ? ay : by); c.lineTo(px, (px === ax ? ay : by) - 30); c.stroke();
    }
    for (let i = 0; i < br.n; i++) {
      const u = (i + 0.5) / br.n;
      c.save(); c.translate(lerp(ax, bx, u), lerp(ay, by, u)); c.rotate(Math.atan2(by - ay, bx - ax));
      c.fillStyle = i % 2 ? '#b77c4e' : '#c98f5f';
      roundRectPath(c, -span / br.n / 2 + 1, -4, span / br.n - 2, 7, 2); c.fill();
      c.fillStyle = 'rgba(244,251,255,.85)';
      roundRectPath(c, -span / br.n / 2 + 3, -6, span / br.n - 6, 2.6, 1.3); c.fill();
      c.restore();
    }
  }

  // pines & a lantern post along the slice
  for (let k = 0; k < 9; k++) {
    const wx = x0 + 80 + rng() * (Ww - 200);
    const wy = level.terrainYAt(wx);
    if (wy === null || (firstRamp && wx > firstRamp.x0 - 80 && wx < firstRamp.x1 + 120)) continue;
    const px = mapX(wx), py = toY(wy) - 2, h = 22 + rng() * 24;
    // shadow
    c.fillStyle = 'rgba(4,12,28,.25)'; c.beginPath(); c.ellipse(px, py + 1, h * 0.38, 3.2, 0, 0, TAU); c.fill();
    // trunk
    c.fillStyle = '#4a302b'; c.fillRect(px - 1.6, py - h * 0.28, 3.2, h * 0.3);
    for (let j = 0; j < 3; j++) {
      const w = h * (0.42 - j * 0.09), yb = py - h * (0.2 + j * 0.24), yt = yb - h * 0.42;
      c.fillStyle = j % 2 ? '#14334a' : '#1a4352';
      c.beginPath(); c.moveTo(px, yt); c.lineTo(px + w, yb); c.lineTo(px - w, yb); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(238,249,255,.86)'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(px, yt + 1); c.lineTo(px - w * 0.55, yt + (yb - yt) * 0.62); c.stroke();
    }
    // warm fairy lights
    c.save(); c.globalCompositeOperation = 'lighter';
    drawGlow(c, px, py - h * 0.5, h * 0.42, '#ffc25c', 0.28);
    c.restore();
    c.fillStyle = '#ffd86b'; c.beginPath(); c.arc(px + 2, py - h * 0.42, 1.7, 0, TAU); c.fill();
  }

  // flags at ramp lips, lantern by ramp
  for (const f of level.features) {
    if (f.kind !== 'ramp' || f.x1 < x0 + 30 || f.x1 > x1 - 30) continue;
    const fx = mapX(f.x1), fy = toY(f.y1);
    c.strokeStyle = '#eef3f8'; c.lineWidth = 2; c.beginPath(); c.moveTo(fx, fy + 1); c.lineTo(fx, fy - 28); c.stroke();
    c.fillStyle = '#ff7b45'; c.beginPath(); c.moveTo(fx, fy - 28); c.quadraticCurveTo(fx + 9, fy - 27, fx + 16, fy - 21); c.lineTo(fx, fy - 16); c.closePath(); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(fx, fy - 28); c.lineTo(fx + 8, fy - 24); c.lineTo(fx, fy - 21); c.closePath(); c.fill();
  }

  // hero rider on the snow before the ramp
  let riderWx = x0 + Ww * 0.27;
  if (firstRamp) riderWx = Math.min(riderWx, firstRamp.x0 - 230);
  if (riderWx < x0 + 60) riderWx = x0 + 60;
  const ry = level.terrainYAt(riderWx);
  if (ry !== null) {
    const rx = mapX(riderWx), rpy = toY(ry);
    c.save();
    c.translate(rx, rpy);
    // ground shadow
    c.fillStyle = 'rgba(4,12,28,.3)'; c.beginPath(); c.ellipse(0, 2, 26, 4.5, 0, 0, TAU); c.fill();
    // headlight cone
    c.save(); c.globalCompositeOperation = 'lighter';
    const beam = c.createLinearGradient(10, -12, 96, -12);
    beam.addColorStop(0, 'rgba(255,231,150,.5)'); beam.addColorStop(1, 'rgba(255,218,130,0)');
    c.fillStyle = beam;
    c.beginPath(); c.moveTo(12, -18); c.lineTo(98, -42); c.lineTo(98, 8); c.lineTo(12, -8); c.closePath(); c.fill();
    c.restore();
    // wheels
    for (const wx of [-15, 16]) {
      c.fillStyle = '#0d1726'; c.beginPath(); c.arc(wx, -7, 7.2, 0, TAU); c.fill();
      c.strokeStyle = '#e3edf6'; c.lineWidth = 2; c.beginPath(); c.arc(wx, -7, 4.4, 0, TAU); c.stroke();
      c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(wx, -7, 1.7, 0, TAU); c.fill();
    }
    // swing arm + fork
    c.strokeStyle = '#c7d4e2'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-4, -10); c.lineTo(-15, -7); c.moveTo(10, -13); c.lineTo(16, -7); c.stroke();
    // yellow body
    c.fillStyle = '#ffcf3c'; c.strokeStyle = '#4d2e07'; c.lineWidth = 1.3; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-17, -11); c.quadraticCurveTo(-12, -20, 0, -20); c.lineTo(10, -19);
    c.quadraticCurveTo(19, -17, 19, -10); c.lineTo(8, -7); c.lineTo(-13, -7); c.closePath();
    c.fill(); c.stroke();
    // teal stripe
    c.strokeStyle = '#12b3ad'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(-12, -10); c.lineTo(9, -10); c.stroke();
    // windscreen
    c.fillStyle = 'rgba(160,232,246,.6)'; c.strokeStyle = 'rgba(220,250,255,.9)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(11, -19); c.quadraticCurveTo(8, -28, 4, -32); c.quadraticCurveTo(16, -31, 18, -18); c.closePath(); c.fill(); c.stroke();
    // headlight
    c.save(); c.globalCompositeOperation = 'lighter'; drawGlow(c, 19, -12, 13, '#ffe07a', 0.7); c.restore();
    c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(19, -12, 3, 0, TAU); c.fill();
    // rider torso
    c.fillStyle = '#14b7b3'; c.strokeStyle = '#052733'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-10, -17); c.quadraticCurveTo(-6, -31, 1, -33); c.quadraticCurveTo(8, -32, 7, -22); c.quadraticCurveTo(3, -15, -3, -15); c.closePath(); c.fill(); c.stroke();
    // arm + leg
    c.strokeStyle = '#0c8f9b'; c.lineWidth = 4.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(3, -28); c.lineTo(12, -21); c.stroke();
    c.strokeStyle = '#1c2e4b'; c.lineWidth = 4.6;
    c.beginPath(); c.moveTo(-3, -15); c.lineTo(5, -12); c.lineTo(3, -3); c.stroke();
    c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -23); c.quadraticCurveTo(-25, -25, -31, -22); c.stroke();
    // helmet
    c.fillStyle = '#f4fbff'; c.strokeStyle = '#0a2238'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(1.5, -36, 7, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#12b5b0'; c.beginPath(); c.arc(1.5, -36, 7, -2.5, -0.75); c.lineTo(1.5, -36); c.closePath(); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(-2, -42.5); c.quadraticCurveTo(6, -44.5, 11, -40); c.quadraticCurveTo(4, -41, -1, -39); c.closePath(); c.fill();
    c.fillStyle = '#123d66'; c.beginPath(); c.moveTo(3.5, -38.5); c.quadraticCurveTo(7.5, -38, 10, -35.5); c.lineTo(8, -32.5); c.quadraticCurveTo(5, -33, 3, -35); c.closePath(); c.fill();
    c.restore();
  }

  // sparkles drifting in the sky
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 6; k++) {
    drawSparkle(c, 30 + rng() * (CW - 60), 22 + rng() * 70, 3 + rng() * 4, 0.35 + rng() * 0.45, '#ffffff');
  }
  c.restore();

  // gentle darkening at the edges so overlay labels stay readable
  const top = c.createLinearGradient(0, 0, 0, 70);
  top.addColorStop(0, 'rgba(4,10,24,.38)'); top.addColorStop(1, 'rgba(4,10,24,0)');
  c.fillStyle = top; c.fillRect(0, 0, CW, 70);
}
