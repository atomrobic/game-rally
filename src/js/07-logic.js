/* ---------------- level hazards: breakable bridges & falling icicles ---------------- */
const HAZARD = { icicleShake: 0.28, icicleGravity: 1950 };

function makeHazardOut() {
  return { events: [], crash: null };
}

function resetBridge(br, stayBroken = false) {
  br.brokenAnim.length = 0;
  if (stayBroken) { br.state = 'broken'; br.timer = br.life; br.brokenCount = br.n; }
  else { br.state = 'idle'; br.timer = 0; br.brokenCount = 0; br.triggeredOnce = false; }
  for (const s of br.segs) s.active = !stayBroken;
}

function resetIcicle(ic) {
  ic.state = 'hang'; ic.timer = 0; ic.vy = 0; ic.y = ic.topY;
}

/* Reset every hazard the rider would meet again after respawning at x. */
function resetHazardsAfter(level, x) {
  for (const br of level.bridges) {
    if (br.x0 > x - 36) resetBridge(br, false);
  }
  for (const ic of level.icicles) {
    if (ic.triggerX > x - 24) resetIcicle(ic);
  }
  if (level.bulbs) {
    for (const bl of level.bulbs) {
      if (bl.x > x - 24) bl.collected = false;
    }
  }
}

function resetAllHazards(level) {
  for (const br of level.bridges) resetBridge(br, false);
  for (const ic of level.icicles) resetIcicle(ic);
  if (level.bulbs) {
    for (const bl of level.bulbs) bl.collected = false;
  }
}

function segNearCircle(ax, ay, bx, by, cx, cy, r) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((cx - ax) * dx + (cy - ay) * dy) / l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = ax + dx * t, py = ay + dy * t;
  const ddx = cx - px, ddy = cy - py;
  return ddx * ddx + ddy * ddy <= r * r;
}

/* Advance bridges and icicles by dt. Returns nothing; events/crash go in out. */
function updateHazards(level, bike, dt, out, opts = {}) {
  out.events.length = 0; out.crash = null;

  // ----- breakable bridges -----
  for (const br of level.bridges) {
    if (br.state === 'idle') {
      if (bike.x >= br.x0 - 3 && bike.x <= br.x1 + 20) {
        br.state = 'breaking'; br.timer = 0; br.triggeredOnce = true;
        out.events.push({ type: 'bridgeCreak', br });
      }
    } else if (br.state === 'breaking') {
      br.timer = Math.min(br.life, br.timer + dt);
      const want = Math.min(br.n, Math.floor((br.timer / br.life) * br.n + 1e-6));
      while (br.brokenCount < want) {
        const i = br.brokenCount;
        const seg = br.segs[i];
        if (seg) seg.active = false;
        const w = (br.x1 - br.x0) / br.n;
        const u = (i + 0.5) / br.n;
        br.brokenAnim.push({
          x: lerp(br.x0, br.x1, u), y: lerp(br.y0, br.y1, u) + 3,
          vx: 26 + Math.random() * 34, vy: -18 - Math.random() * 26,
          rot: Math.atan2(br.y1 - br.y0, br.x1 - br.x0), vr: (Math.random() - 0.5) * 5.5,
          w: w + 1.5, alpha: 1, life: 0, shade: i % 2 ? '#a56c43' : '#bb8252'
        });
        br.brokenCount++;
        out.events.push({ type: 'crack', br, plank: i });
      }
      if (br.timer >= br.life - 1e-9 && br.brokenCount >= br.n) br.state = 'broken';
    }
    // tumbling planks
    for (let i = br.brokenAnim.length - 1; i >= 0; i--) {
      const fp = br.brokenAnim[i];
      fp.life += dt;
      fp.vy += 1500 * dt;
      fp.x += fp.vx * dt; fp.y += fp.vy * dt; fp.rot += fp.vr * dt;
      fp.alpha = clamp(1.25 - fp.life / 0.95, 0, 1);
      if (fp.alpha <= 0 || fp.y > level.killY + 500) br.brokenAnim.splice(i, 1);
    }
  }

  // ----- colour bulbs -----
  if (!opts.noCrash && level.bulbs) {
    for (const bl of level.bulbs) {
      if (bl.collected) continue;
      const dx = bl.x - bike.x, dy = bl.y - (bike.y - 16);
      if (dx * dx + dy * dy <= 44 * 44) {
        bl.collected = true;
        bike.rainbow = 10.0;
        out.events.push({ type: 'bulbCollect', bulb: bl });
      }
    }
  }

  // ----- falling icicles -----
  const hc = bikeLocal(bike, BIKE.headLocal.x, BIKE.headLocal.y);
  const tc = bikeLocal(bike, -7, -30);
  for (const ic of level.icicles) {
    if (ic.state === 'hang') {
      if (bike.x >= ic.triggerX && bike.x < ic.x + 34) {
        ic.state = 'shake'; ic.timer = 0;
        out.events.push({ type: 'icicleShake', ic });
      }
    } else if (ic.state === 'shake') {
      ic.timer += dt;
      if (ic.timer >= HAZARD.icicleShake) {
        ic.state = 'fall'; ic.timer = 0; ic.y = ic.topY; ic.vy = 70;
        out.events.push({ type: 'icicleFall', ic });
      }
    } else if (ic.state === 'fall') {
      ic.vy += HAZARD.icicleGravity * dt;
      ic.y += ic.vy * dt;
      const hitRider = bike.invuln <= 0 && !opts.noCrash && ic.y < ic.groundY + 4 && (
        segNearCircle(ic.x, ic.y, ic.x, ic.y + ic.len, hc.x, hc.y, BIKE.headR + 8) ||
        segNearCircle(ic.x, ic.y, ic.x, ic.y + ic.len, tc.x, tc.y, 16 + 8)
      );
      if (hitRider) {
        ic.state = 'broken'; ic.timer = 0;
        out.events.push({ type: 'icicleShatter', ic, hit: true, x: ic.x, y: ic.y + ic.len, groundY: ic.groundY });
        if (!out.crash) out.crash = 'icicle';
      } else if (ic.y + ic.len >= ic.groundY - 3) {
        ic.state = 'broken'; ic.timer = 0;
        out.events.push({ type: 'icicleShatter', ic, hit: false, x: ic.x, y: ic.groundY - 2, groundY: ic.groundY });
      }
    }
  }
  return out;
}
