// Detailed jump / hazard diagnostics for any level index
// usage: node tests/jumpdiag.js <idx> [gas|flip] [th]
const { S, DT } = require('./sim2.js');

const idx = parseInt(process.argv[2] || '0', 10);
const mode = process.argv[3] || 'gas';
const th = parseFloat(process.argv[4] || '5.6');
const spec = S.LEVEL_SPECS[idx];
const lv = S.buildLevel(spec);
const cp0 = lv.checkpoints[0];
const bike = S.createBike(lv, cp0.x, cp0.groundY), ev = S.makePhysicsEvents(), hz = S.makeHazardOut();
let t = 0, cpIdx = 0, crashLock = 0, lastCpCrash = 0;
let jumps = [], crashes = [], bridgeLog = {}, hzLog = [];
const ctrl = { up: true, down: false, left: false, right: false };
let flipDone = false;
let wasGround = true;
for (let i = 0; i < 240 * 50; i++) {
  if (crashLock <= 0) {
    ctrl.up = true; ctrl.down = ctrl.left = ctrl.right = false;
    if (mode === 'flip') {
      let inJump = false;
      for (const f of lv.features) if (f.kind === 'ramp' && bike.x > f.x0 - 90 && bike.x < f.x1 + 520) inJump = true;
      if (!bike.ground || !inJump) { flipDone = false; } else {
        if (bike.air.time > 0.05 && bike.air.rot > th) flipDone = true;
        ctrl.right = !flipDone;
      }
    }
  } else { ctrl.up = ctrl.down = ctrl.left = ctrl.right = false; }
  S.stepPhysics(lv, bike, ctrl, DT, ev);
  t += DT;
  if (ev.launched) jumps.push({ t: +t.toFixed(2), x: Math.round(bike.x), y: Math.round(bike.y), vx: Math.round(bike.vx), vy: Math.round(bike.vy) });
  if (ev.landed) jumps.push({ t: +t.toFixed(2), land: Math.round(bike.x), y: Math.round(bike.y), airT: +ev.airTime.toFixed(2), rot: +ev.airRot.toFixed(2), imp: Math.round(ev.landImpact) });
  if (ev.flips > 0) jumps.push({ t: +t.toFixed(2), flips: ev.flips, dir: ev.flipDir });
  let crashed = crashLock <= 0 ? (ev.crash || null) : null;
  if (crashLock <= 0) {
    S.updateHazards(lv, bike, DT, hz, { noCrash: !!crashed });
    if (!crashed && hz.crash) crashed = hz.crash;
    for (const e of hz.events) if (e.type !== 'bridgeCreak' && e.type !== 'crack') hzLog.push(t.toFixed(2) + ' ' + e.type + (e.ic ? '@' + e.ic.x + (e.hit ? ' HIT' : '') : ''));
    for (const br of lv.bridges) {
      const key = br.x0;
      const state = br.state + ':' + br.brokenCount + '/' + br.n;
      if (br.state !== 'idle' && bridgeLog[key] === undefined) bridgeLog[key] = { t: +t.toFixed(2), x: Math.round(bike.x), v: Math.round(bike.vx), first: state };
    }
  }
  if (crashed && crashLock <= 0) {
    crashes.push({ t: +t.toFixed(2), why: crashed, x: Math.round(bike.x), y: Math.round(bike.y), a: +bike.a.toFixed(2), vx: Math.round(bike.vx), vy: Math.round(bike.vy), cp: cpIdx, sinceCp: +(t - lastCpCrash).toFixed(2) });
    crashLock = 1.0;
    jumps.push({ t: +t.toFixed(2), CRASH: crashed, x: Math.round(bike.x), y: Math.round(bike.y), a: +bike.a.toFixed(2), vx: Math.round(bike.vx), vy: Math.round(bike.vy) });
  }
  if (crashLock > 0) {
    crashLock -= DT;
    if (crashLock <= 0) {
      crashLock = 0;
      const cp = lv.checkpoints[cpIdx];
      Object.assign(bike, S.createBike(lv, cp.x, cp.groundY));
      bike.invuln = 0.65; lastCpCrash = t;
      S.resetHazardsAfter(lv, cp.x);
      jumps.push({ t: +t.toFixed(2), RESPAWN: cp.x, onGround: bike.ground, y: Math.round(bike.y) });
    }
  }
  while (cpIdx + 1 < lv.checkpoints.length && bike.x >= lv.checkpoints[cpIdx + 1].x) { cpIdx++; jump2(t, bike.x, cpIdx); }
  if (crashLock <= 0 && bike.x >= lv.finishX) { console.log('FINISH t=' + t.toFixed(2)); break; }
}
function jump2(t, x, cp) { jumps.push({ t: +t.toFixed(2), CHECKPOINT: cp, x: Math.round(x) }); }
for (const m of jumps) console.log(JSON.stringify(m));
console.log('bridges', JSON.stringify(bridgeLog));
console.log('hz', hzLog.join(' | '));
console.log('crashes', JSON.stringify(crashes));
