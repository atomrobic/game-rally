/* ---------------- track construction & scenery ---------------- */
const TRACK_STEP = 8;

class TrackBuilder {
  constructor(startX = 0, startY = 0) {
    this.startX = startX; this.startY = startY;
    this.x = startX; this.y = startY;
    this.curSlope = 0;
    this.points = [{ x: startX, y: startY, mat: 'snow', kind: 'start' }];
    this.chunks = []; this.gaps = []; this.bridges = []; this.features = []; this.bulbs = [];
  }

  _ensurePoints() {
    if (!this.points.length) this.points.push({ x: this.x, y: this.y, mat: 'snow', kind: 'join' });
  }
  _finalizeChunk() {
    if (this.points.length >= 2) {
      const pts = this.points;
      this.chunks.push({ points: pts, x0: pts[0].x, x1: pts[pts.length - 1].x, y0: pts[0].y, y1: pts[pts.length - 1].y });
    }
    this.points = [];
  }

  /* Cubic Hermite section: y is down-positive, slopes are dy/dx. */
  section(len, dy, opts = {}) {
    const m0 = opts.m0 !== undefined ? opts.m0 : this.curSlope;
    const m1 = opts.m1 !== undefined ? opts.m1 : 0;
    const kind = opts.kind || 'hill';
    const mat = opts.mat || 'snow';
    const wave = opts.wave || 0;
    const cycles = opts.cycles || 1;
    this._ensurePoints();
    const x0 = this.x, y0 = this.y, y1 = y0 + dy;
    const n = Math.max(1, Math.round(len / TRACK_STEP));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const h00 = 2 * t * t * t - 3 * t * t + 1;
      const h10 = t * t * t - 2 * t * t + t;
      const h01 = -2 * t * t * t + 3 * t * t;
      const h11 = t * t * t - t * t;
      let y = h00 * y0 + h10 * (len * m0) + h01 * y1 + h11 * (len * m1);
      if (wave) y += wave * Math.sin(TAU * cycles * t);
      this.points.push({ x: x0 + len * t, y, mat, kind });
    }
    let endSlope = m1;
    if (wave) endSlope += (wave * TAU * cycles * Math.cos(TAU * cycles)) / len;
    else {
      // analytic slope at t=1 of the Hermite polynomial (always m1, kept explicit for clarity)
      const d = ((6 - 6) * y0 + (3 - 4 + 1) * (len * m0) + (-6 + 6) * y1 + (3 - 2) * (len * m1)) / len;
      endSlope = d;
    }
    this.curSlope = endSlope;
    this.x = x0 + len; this.y = y1;
    const feature = { x0, x1: x0 + len, y0, y1, kind, mat, slopeStart: m0, slopeEnd: endSlope };
    this.features.push(feature);
    return feature;
  }

  flat(len, opts) { return this.section(len, 0, Object.assign({ m0: this.curSlope, m1: 0, kind: 'flat' }, opts || {})); }
  hill(len, dy, opts) { return this.section(len, dy, Object.assign({ m0: 0, m1: 0, kind: 'hill' }, opts || {})); }
  kick(len, up, slopeEnd, opts) { return this.section(len, -up, Object.assign({ m0: 0, m1: -slopeEnd, kind: 'ramp' }, opts || {})); }
  land(len, drop, slopeStart, opts) { return this.section(len, drop, Object.assign({ m0: slopeStart, m1: 0, kind: 'landing' }, opts || {})); }
  whoops(len, amp, cycles, opts) { return this.section(len, (opts && opts.dy) || 0, Object.assign({ m0: 0, m1: 0, wave: amp, cycles, kind: 'whoops' }, opts || {})); }
  ice(len, dy, opts) {
    const x0 = this.x, y0 = this.y;
    const res = this.section(len, dy, Object.assign({ m0: 0, m1: 0, mat: 'snow', kind: 'hill' }, opts || {}));
    const bx = x0 + len * 0.5;
    const by = y0 + dy * 0.5 - 36;
    this.bulbs.push({ x: bx, y: by, baseY: by, collected: false, phase: this.bulbs.length * 1.4 });
    return res;
  }

  gap(len, dy = 0, opts = {}) {
    this._finalizeChunk();
    const g = { id: this.gaps.length, x0: this.x, x1: this.x + len, y0: this.y, y1: this.y + dy, bridge: null };
    this.gaps.push(g);
    this.x += len; this.y += dy; this.curSlope = 0;
    if (opts.bridge) {
      const bcfg = opts.bridge;
      const n = Math.max(4, bcfg.planks || Math.round(len / 30));
      const br = {
        id: this.bridges.length, gap: g, x0: g.x0, x1: g.x1, y0: g.y0, y1: g.y1,
        life: bcfg.life || 1.7, n, state: 'idle', timer: 0, brokenCount: 0,
        segs: [], brokenAnim: [], triggeredOnce: false
      };
      g.bridge = br; this.bridges.push(br);
    }
    return g;
  }
}

const MATERIALS = {
  snow: { mu: 1.55, roll: 8.0, name: 'snow' },
  ice: { mu: 0.05, roll: 0.8, name: 'ice' },
  wood: { mu: 1.34, roll: 6.0, name: 'wood' }
};

function buildLevel(spec) {
  const b = new TrackBuilder(0, 0);
  spec.build(b);
  b._finalizeChunk();
  if (!b.chunks.length) throw new Error('Level ' + spec.name + ' has no terrain');

  const chunks = b.chunks;
  // Visual/collision aprons: terrain continues off-both-ends so the camera
  // never sees an empty cliff edge at the start line or after the finish.
  {
    const first = chunks[0], last = chunks[chunks.length - 1];
    const leftPts = [];
    for (let x = -1440; x < first.x0; x += TRACK_STEP) leftPts.push({ x, y: first.y0, mat: 'snow', kind: 'apron' });
    leftPts.push({ x: first.x0, y: first.y0, mat: 'snow', kind: 'apron' });
    if (leftPts.length > 1) chunks.unshift({ points: leftPts, x0: leftPts[0].x, x1: first.x0, y0: first.y0, y1: first.y0, apron: true });
    const rightPts = [{ x: last.x1, y: last.y1, mat: 'snow', kind: 'apron' }];
    for (let x = last.x1 + TRACK_STEP; x <= last.x1 + 1680; x += TRACK_STEP) rightPts.push({ x, y: last.y1, mat: 'snow', kind: 'apron' });
    chunks.push({ points: rightPts, x0: last.x1, x1: rightPts[rightPts.length - 1].x, y0: last.y1, y1: last.y1, apron: true });
    // terrainYAt searches by chunk ranges in sorted order, which still holds.
  }
  const colliders = [];
  chunks.forEach((ch, ci) => {
    const pts = ch.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      colliders.push({
        x1: p.x, y1: p.y, x2: q.x, y2: q.y, mat: p.mat, active: true, bridge: -1, plank: -1, chunk: ci
      });
    }
  });
  // bridge planks
  for (const br of b.bridges) {
    const w = (br.x1 - br.x0) / br.n;
    for (let i = 0; i < br.n; i++) {
      const ax = br.x0 + w * i, bx = br.x0 + w * (i + 1);
      const ay = lerp(br.y0, br.y1, i / br.n), by = lerp(br.y0, br.y1, (i + 1) / br.n);
      const seg = { x1: ax, y1: ay, x2: bx, y2: by, mat: 'wood', active: true, bridge: br.id, plank: i, chunk: -1 };
      br.segs.push(seg);
      colliders.push(seg);
    }
  }
  colliders.sort((a, c) => a.x1 - c.x1);
  colliders.forEach((s, i) => {
    s.dx = s.x2 - s.x1; s.dy = s.y2 - s.y1; s.len2 = s.dx * s.dx + s.dy * s.dy || 1;
    s.len = Math.sqrt(s.len2); s.tx = s.dx / s.len; s.ty = s.dy / s.len;
    s.nx = s.ty; s.ny = -s.tx; s.index = i;
  });

  function terrainYAt(x) {
    let lo = 0, hi = chunks.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, ch = chunks[mid];
      if (x < ch.x0) hi = mid - 1;
      else if (x > ch.x1) lo = mid + 1;
      else {
        const pts = ch.points;
        let a = 0, c = pts.length - 1;
        while (c - a > 1) {
          const m = (a + c) >> 1;
          if (pts[m].x <= x) a = m; else c = m;
        }
        const p = pts[a], q = pts[c];
        const t = (x - p.x) / Math.max(1e-6, q.x - p.x);
        return lerp(p.y, q.y, clamp(t, 0, 1));
      }
    }
    return null;
  }
  function slopeAt(x) {
    const eps = 5;
    const a = terrainYAt(x - eps), c = terrainYAt(x + eps);
    if (a === null || c === null) return 0;
    return (c - a) / (2 * eps);
  }

  // checkpoint & finish validation
  const startX = spec.startX || 100;
  const finishX = spec.finishX || (b.x - 100);
  const endX = b.x;
  if (terrainYAt(startX) === null) throw new Error(spec.name + ': start is over a gap');
  if (terrainYAt(finishX) === null) throw new Error(spec.name + ': finish is over a gap');
  const checkpoints = [{ x: startX, groundY: terrainYAt(startX), num: 0 }];
  (spec.checkpoints || []).slice().sort((a, c) => a - c).forEach((x) => {
    if (x <= startX + 80 || x >= finishX - 40) return;
    const gy = terrainYAt(x);
    if (gy === null) throw new Error(spec.name + ': checkpoint at ' + x + ' is over a gap');
    if (checkpoints.some(c => Math.abs(c.x - x) < 30)) return;
    checkpoints.push({ x, groundY: gy, num: checkpoints.length });
  });

  const icicles = (spec.icicles || []).map((ic, i) => {
    const gy = terrainYAt(ic.x);
    if (gy === null) throw new Error(spec.name + ': icicle at ' + ic.x + ' is over a gap');
    const beamH = ic.beam || 214, len = ic.len || 78, trigger = ic.trigger || 320;
    const topY = gy - beamH + 8;
    return {
      id: i, x: ic.x, groundY: gy, beamY: gy - beamH, topY, y: topY, len, triggerDist: trigger,
      triggerX: ic.x - trigger, state: 'hang', timer: 0, vy: 0, shake: 0, seed: 1337 + i * 97,
      brokenAt: 0, hitCooldown: 0, _hint: ic.hint !== false
    };
  });

  let minY = Infinity, maxY = -Infinity;
  chunks.forEach(ch => ch.points.forEach(p => { if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y; }));

  const bulbs = b.bulbs.map((bl) => {
    const gy = terrainYAt(bl.x);
    const y = gy !== null ? gy - 36 : bl.y;
    return { x: bl.x, y, baseY: y, collected: false, phase: bl.phase };
  });

  const level = {
    spec, id: spec.id, seed: spec.seed || 1, chunks, gaps: b.gaps, bridges: b.bridges, features: b.features,
    colliders, icicles, bulbs, checkpoints, startX, finishX, endX, minY, maxY, killY: maxY + 520,
    terrainYAt, slopeAt, startY: terrainYAt(startX), finishY: terrainYAt(finishX)
  };

  // ---------- decorative scenery (world space, behind the track) ----------
  const rng = mulberry32((spec.seed || 1) * 7919 + 13);
  const trees = [], cabins = [], lanterns = [], flags = [];

  function nearGap(x, margin) {
    for (const g of b.gaps) if (x > g.x0 - margin && x < g.x1 + margin) return true;
    return false;
  }
  function nearGate(x, margin) {
    for (const c of checkpoints) if (Math.abs(c.x - x) < margin) return true;
    if (Math.abs(finishX - x) < margin + 40) return true;
    if (Math.abs(startX - 20 - x) < margin) return true;
    for (const ic of icicles) if (Math.abs(ic.x - x) < margin) return true;
    return false;
  }

  const cabinXs = spec.cabins || [];
  cabinXs.forEach((cx, i) => {
    const gy = terrainYAt(cx);
    if (gy === null) return;
    cabins.push({ x: cx, baseY: gy + 1, scale: 0.9 + rng() * 0.22, flip: i % 2 === 1, seed: Math.floor(rng() * 1e6), smoke: rng() * 10 });
  });

  let tx = (spec.startX || 100) + 190;
  while (tx < endX - 30) {
    const gy = terrainYAt(tx);
    const nearCabin = cabins.some(c => Math.abs(c.x - tx) < 105 * c.scale);
    if (gy !== null && !nearGap(tx, 46) && !nearGate(tx, 44) && !nearCabin && Math.abs(slopeAt(tx)) < 0.85) {
      const r = rng();
      if (r < 0.74) {
        trees.push({
          x: tx, baseY: gy + 3, scale: 0.72 + rng() * 0.64, seed: Math.floor(rng() * 1e6),
          decorated: rng() < 0.46, tint: rng(), depth: rng()
        });
      }
    }
    tx += 52 + rng() * 84;
  }
  trees.sort((a, c) => a.baseY - c.baseY || a.scale - c.scale);

  let lx = (spec.lanternStart !== undefined ? spec.lanternStart : (spec.startX || 100) + 230);
  const lstep = spec.lanternStep || 360;
  while (lx < endX - 70) {
    const gy = terrainYAt(lx);
    if (gy !== null && !nearGap(lx, 32) && !nearGate(lx, 30) && Math.abs(slopeAt(lx)) < 0.55) {
      lanterns.push({ x: lx, baseY: gy + 3, scale: 0.92 + rng() * 0.16, seed: Math.floor(rng() * 1e6) });
    }
    lx += lstep + (rng() - 0.5) * 30;
  }

  b.features.forEach(f => {
    if (f.kind === 'ramp') flags.push({ x: f.x1, y: f.y1, kind: 'ramp' });
    if (f.kind === 'landing') flags.push({ x: f.x0, y: f.y0, kind: 'landing' });
  });

  level.scenery = { trees, cabins, lanterns, flags };
  return level;
}

/* nearest active collider circle query */
function hitCircle(level, px, py, R) {
  const cols = level.colliders;
  const n = cols.length;
  let lo = 0, hi = n;
  const left = px - R;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cols[mid].x2 < left) lo = mid + 1; else hi = mid;
  }
  let best = null;
  const right = px + R;
  for (let i = lo; i < n; i++) {
    const s = cols[i];
    if (s.x1 > right) break;
    if (s.active === false) continue;
    let t = ((px - s.x1) * s.dx + (py - s.y1) * s.dy) / s.len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = s.x1 + s.dx * t, cy = s.y1 + s.dy * t;
    let dx = px - cx, dy = py - cy;
    let dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < R) {
      let nx, ny;
      if (dist > 1e-5) { nx = dx / dist; ny = dy / dist; }
      else { nx = s.nx || 0; ny = s.ny || -1; dist = 1e-5; }
      const pen = R - dist;
      if (!best || pen > best.pen) best = { pen, dist, nx, ny, cx, cy, mat: s.mat, seg: s, t };
    }
  }
  return best;
}
