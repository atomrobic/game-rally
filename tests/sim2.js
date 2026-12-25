// Physics + hazards simulation harness (Node, no browser required)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..', 'src', 'js');
const files = ['01-utils.js', '02-audio.js', '03-track.js', '03b-levels.js', '04-physics.js', '07-logic.js'];
let code = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
code += `\n;globalThis.__sim = { LEVEL_SPECS, THEMES, buildLevel, createBike, stepPhysics, makePhysicsEvents, BIKE, GRAVITY, MATERIALS, hitCircle, TAU, updateHazards, makeHazardOut, resetHazardsAfter, resetAllHazards };`;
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
  const spec = opts.spec || S.LEVEL_SPECS[levelIdx];
  const level = opts.level || S.buildLevel(spec);
  const cp0 = level.checkpoints[0];
  const bike = S.createBike(level, cp0.x, cp0.groundY);
  const ev = S.makePhysicsEvents();
  const hz = S.makeHazardOut();
  const ctrl = { up: opts.gas !== false, down: false, left: false, right: false };
  let t = 0, cpIdx = 0, flips = 0, bonus = 0, crashes = [], finishT = null;
  let crashLock = 0;
  const trace = [];
  const maxT = opts.maxT || 80;
  let nextLog = 0;
  let jumpLog = [];
  let wasGround = true;
  let lastLogT = -10;
  let icicleEvents = 0, cracks = 0;
  const prevHazards = opts.hazards !== false;
  while (t < maxT) {
    if (opts.ai) opts.ai({ bike, level, t, ctrl, ev, cpIdx, ctrlSet(part) { Object.assign(ctrl, part); } });
    if (crashLock > 0) {
      // during the crash animation in game, physics still applies but inputs are zero and no further crashes
      ctrl.up = ctrl.down = ctrl.left = ctrl.right = false;
    }
    S.stepPhysics(level, bike, ctrl, DT, ev);
    t += DT;
    let crashed = ev.crash || null;
    if (crashLock <= 0) {
      S.updateHazards(level, bike, DT, hz, { noCrash: crashed ? true : false });
      for (const e of hz.events) {
        if (e.type === 'crack') cracks++;
        if (e.type === 'icicleShatter') icicleEvents++;
        if (opts.verboseHazard && (e.type === 'bridgeCreak' || e.type === 'icicleShake' || e.type === 'icicleFall' || e.type === 'icicleShatter')) {
          console.log('   hz', t.toFixed(2), e.type, e.ic ? 'x=' + e.ic.x + ' hit=' + !!e.hit : '');
        }
      }
      if (!crashed && hz.crash) crashed = hz.crash;
    }
    if (crashed && crashLock <= 0) {
      crashes.push({ t: +t.toFixed(2), reason: crashed, x: Math.round(bike.x), y: Math.round(bike.y), vx: Math.round(bike.vx), cp: cpIdx });
      if (opts.stopOnCrash) break;
      crashLock = 1.0;
      if (opts.verboseCrash) console.log('   crash', crashes[crashes.length - 1]);
    }
    if (crashLock > 0) {
      crashLock -= DT;
      if (crashLock <= 0) {
        crashLock = 0;
        const cp = level.checkpoints[cpIdx];
        const nb = S.createBike(level, cp.x, cp.groundY);
        Object.assign(bike, nb);
        bike.invuln = 0.65;
        S.resetHazardsAfter(level, cp.x);
        S.resetAllHazards; // no-op reference
        for (const k of Object.keys(ctrl)) ctrl[k] = false;
        if (opts.gas !== false) ctrl.up = true;
        if (opts.onRespawn) opts.onRespawn(cp);
        if (crashes.length > 30) break;
      }
    }
    if (opts.tick) opts.tick({ bike, level, t, ctrl, hz, cpIdx });
    if (ev.flips > 0) {
      flips += ev.flips; bonus += 1.5 * ev.flips;
      if (opts.verboseFlips) console.log('   flips', t.toFixed(2), ev.flips, ev.flipDir, 'x', bike.x.toFixed(0), 'air', ev.airTime.toFixed(2));
    }
    while (cpIdx + 1 < level.checkpoints.length && bike.x >= level.checkpoints[cpIdx + 1].x) cpIdx++;
    if (crashLock <= 0 && bike.x >= level.finishX) {
      return { finished: true, time: t, net: Math.max(0.01, t - bonus), flips, bonus, crashes, cpIdx, trace, cracks, icicleEvents };
    }
    if (bike.x - lastLogT > 0 && t >= nextLog) {
      trace.push({ t: +t.toFixed(2), x: Math.round(bike.x), y: Math.round(bike.y), v: Math.round(Math.hypot(bike.vx, bike.vy)), a: +bike.a.toFixed(2), cp: cpIdx });
      nextLog += (opts.logEvery || 1.0);
    }
  }
  return { finished: false, time: t, x: bike.x, y: bike.y, flips, bonus, crashes, cpIdx, trace, cracks, icicleEvents };
}

module.exports = { S, simulate, DT };

if (require.main === module) {
  const idx = parseInt(process.argv[2] || '0', 10);
  const spec = S.LEVEL_SPECS[idx];
  console.log('Level', idx + 1, spec && spec.name);
  const level = S.buildLevel(spec);
  console.log('endX', level.endX, 'finishX', level.finishX, 'chunks', level.chunks.length, 'gaps', level.gaps.map(g => [g.x0, g.x1, g.y0, g.y1, !!g.bridge]), 'cps', level.checkpoints.map(c => [c.x, +c.groundY.toFixed(1)]));
  console.log('bridges', level.bridges.map(b => ({ x0: b.x0, x1: b.x1, life: b.life })));
  const res = simulate(idx, { maxT: 70, verboseHazard: true, verboseCrash: true, verboseFlips: true, stopOnCrash: process.argv.includes('--stop') });
  console.log(JSON.stringify(Object.assign({}, res, { trace: (res.trace || []).filter((_, i) => i % 2 === 0) }), (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v), 1));
}
