// Physics simulation harness (Node, no browser required)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..', 'src', 'js');
const files = ['01-utils.js', '02-audio.js', '03-track.js', '03b-levels.js', '04-physics.js'];
let code = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
code += `\n;globalThis.__sim = { LEVEL_SPECS, buildLevel, createBike, stepPhysics, makePhysicsEvents, BIKE, GRAVITY, MATERIALS, hitCircle, TAU };`;
const sandbox = {
  console, Math, Date, performance,
  localStorage: { getItem: () => null, setItem: () => {} },
  window: {}, document: {}
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const S = sandbox.__sim;
const DT = 1 / 240;

function simulate(levelIdx, opts = {}) {
  const spec = S.LEVEL_SPECS[levelIdx];
  const level = S.buildLevel(spec);
  const cp0 = level.checkpoints[0];
  const bike = S.createBike(level, cp0.x, cp0.groundY);
  const ev = S.makePhysicsEvents();
  const inputs = opts.inputs || [{ t: 0, up: true }];
  function ctrlAt(t) {
    const c = { up: false, down: false, left: false, right: false };
    for (const inp of inputs) {
      if (t >= inp.t && t < (inp.until === undefined ? Infinity : inp.until)) {
        if (inp.up !== undefined) c.up = inp.up;
        if (inp.down !== undefined) c.down = inp.down;
        if (inp.left !== undefined) c.left = inp.left;
        if (inp.right !== undefined) c.right = inp.right;
      }
    }
    return c;
  }
  let t = 0, cpIdx = 0, flips = 0, bonus = 0, crashes = [];
  const trace = [];
  const maxT = opts.maxT || 80;
  let nextLog = 0;
  while (t < maxT) {
    if (opts.ai) opts.ai({ bike, level, t, ctrlAt, ev, cpIdx });
    const c = ctrlAt(t);
    S.stepPhysics(level, bike, c, DT, ev);
    t += DT;
    if (ev.crash) {
      crashes.push({ t, reason: ev.crash, x: Math.round(bike.x), y: Math.round(bike.y), vx: Math.round(bike.vx), a: +bike.a.toFixed(2) });
      if (opts.stopOnCrash) break;
      // respawn at checkpoint
      const cp = level.checkpoints[cpIdx];
      const nb = S.createBike(level, cp.x, cp.groundY);
      nb.rWheel.rot = bike.rWheel.rot; nb.fWheel.rot = bike.fWheel.rot;
      Object.assign(bike, nb);
      bike.invuln = 0.4;
      ev.crash = null;
      if (crashes.length > 30) break;
    }
    if (ev.flips > 0) { flips += ev.flips; bonus += 1.5 * ev.flips; }
    while (cpIdx + 1 < level.checkpoints.length && bike.x >= level.checkpoints[cpIdx + 1].x) cpIdx++;
    if (bike.x >= level.finishX) {
      return { finished: true, time: t, net: t - bonus, flips, bonus, crashes, cpIdx, trace };
    }
    if (t >= nextLog) {
      trace.push({ t: +t.toFixed(2), x: Math.round(bike.x), y: Math.round(bike.y), v: Math.round(Math.hypot(bike.vx, bike.vy)), a: +(bike.a).toFixed(2), cp: cpIdx });
      nextLog += (opts.logEvery || 1.0);
    }
  }
  return { finished: false, time: t, x: bike.x, y: bike.y, flips, crashes, cpIdx, trace };
}

if (require.main === module) {
  const idx = parseInt(process.argv[2] || '0', 10);
  const spec = S.LEVEL_SPECS[idx];
  console.log('Level', idx + 1, spec && spec.name);
  const level = S.buildLevel(spec);
  console.log('endX', level.endX, 'finishX', level.finishX, 'chunks', level.chunks.length, 'gaps', level.gaps.map(g => [g.x0, g.x1, g.y0, g.y1, !!g.bridge]), 'cps', level.checkpoints.map(c => [c.x, +c.groundY.toFixed(1)]));
  console.log('bridges', level.bridges.map(b => ({ x0: b.x0, x1: b.x1, life: b.life })));
  const res = simulate(idx, { ai: (ctx) => { for (const br of level.bridges) { if (ctx.bike.x > br.x0 - 40 && ctx.ctrlAt(ctx.t).up) ctx.ctrlAt(ctx.t).up = true; } }, maxT: 60, stopOnCrash: process.argv.includes('--stop') });
  console.log(JSON.stringify(res, (k, v) => (k === 'trace' ? v : typeof v === 'number' ? +v.toFixed(2) : v), 1).slice(0, 5000));
}
module.exports = { S, simulate, DT };
