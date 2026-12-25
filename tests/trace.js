// step trace near a crash: node tests/trace.js <idx> <x0> <x1>
const { S, DT } = require('./sim2.js');
const idx = parseInt(process.argv[2] || '0', 10);
const x0 = parseFloat(process.argv[3] || '0'), x1 = parseFloat(process.argv[4] || '999999');
const spec = S.LEVEL_SPECS[idx];
const lv = S.buildLevel(spec);
const bike = S.createBike(lv, lv.checkpoints[0].x, lv.checkpoints[0].groundY), ev = S.makePhysicsEvents(), hz = S.makeHazardOut();
let t = 0, cpIdx = 0, crashLock = 0, n = 0;
const ctrl = { up: true, down: false, left: false, right: false };
let logging = false;
for (let i = 0; i < 240 * 40; i++) {
  const k = crashLock > 0 ? { up: false, down: false, left: false, right: false } : ctrl;
  S.stepPhysics(lv, bike, k, DT, ev);
  t += DT;
  if (bike.x >= x0 && bike.x <= x1 && crashLock <= 0) {
    n++;
    if (n % 2 === 0) console.log(t.toFixed(3), 'x', bike.x.toFixed(1), 'y', bike.y.toFixed(1), 'a', bike.a.toFixed(3), 'w', bike.w.toFixed(2), 'vx', bike.vx.toFixed(0), 'vy', bike.vy.toFixed(0), 'rC', bike.rWheel.contact ? 1 : 0, 'rComp', bike.rWheel.comp.toFixed(1), 'fC', bike.fWheel.contact ? 1 : 0, 'fComp', bike.fWheel.comp.toFixed(1), 'gr', bike.ground ? 1 : 0, 'crash', ev.crash || '');
  }
  let crashed = crashLock <= 0 ? (ev.crash || null) : null;
  if (crashLock <= 0) { S.updateHazards(lv, bike, DT, hz, { noCrash: !!crashed }); if (hz.crash) crashed = crashed || hz.crash; }
  if (crashed && crashLock <= 0) { console.log('CRASH', t.toFixed(2), crashed, 'x', Math.round(bike.x), 'a', bike.a.toFixed(2)); crashLock = 1.0; }
  if (crashLock > 0) { crashLock -= DT; if (crashLock <= 0) { crashLock = 0; const cp = lv.checkpoints[cpIdx]; Object.assign(bike, S.createBike(lv, cp.x, cp.groundY)); S.resetHazardsAfter(lv, cp.x); } }
  while (cpIdx + 1 < lv.checkpoints.length && bike.x >= lv.checkpoints[cpIdx + 1].x) cpIdx++;
  if (crashLock <= 0 && bike.x >= lv.finishX) { console.log('FINISH', t.toFixed(2)); break; }
}
