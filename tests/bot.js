// Generic bot helpers for level validation in Node
const { S, simulate } = require('./sim2.js');

function layout(idx) {
  const spec = S.LEVEL_SPECS[idx];
  const lv = S.buildLevel(spec);
  return {
    name: spec.name, endX: lv.endX, finishX: lv.finishX, endGap: lv.endX - lv.finishX,
    startY: +lv.startY.toFixed(1), finishY: +lv.finishY.toFixed(1), minY: +lv.minY.toFixed(1), maxY: +lv.maxY.toFixed(1),
    cps: lv.checkpoints.map(c => [c.x, +c.groundY.toFixed(1)]),
    gaps: lv.gaps.map(g => [g.x0, g.x1, +g.y0.toFixed(1), +g.y1.toFixed(1), g.bridge ? 'bridge life ' + g.bridge.life : 'open']),
    icicles: lv.icicles.map(ic => ({ x: ic.x, triggerX: ic.triggerX, topY: +ic.topY.toFixed(1), gy: +ic.groundY.toFixed(1) })),
    features: lv.features.map(f => f.kind + ' ' + Math.round(f.x0) + '-' + Math.round(f.x1))
  };
}

function makeAI(opts = {}) {
  const th = opts.th !== undefined ? opts.th : 5.4;
  const doFlips = opts.flips !== false;
  const icicleBrake = opts.icicleBrake !== false;
  const stopGrace = opts.stopGrace !== undefined ? opts.stopGrace : 22;
  return ({ bike, ctrl, level }) => {
    // icicle avoidance: brake once the icicle starts shaking until it shatters
    let braking = false;
    if (icicleBrake) {
      for (const ic of level.icicles) {
        if (ic.state !== 'broken' && bike.x >= ic.triggerX && bike.x < ic.x - stopGrace) braking = true;
      }
    }
    ctrl.up = !braking;
    ctrl.down = braking;
    // flips on ramp airtime
    let inJump = false;
    for (const f of level.features) {
      if (f.kind === 'ramp' && bike.x > f.x0 - 90 && bike.x < f.x1 + (opts.landWindow || 520)) inJump = true;
    }
    if (!doFlips || bike.ground || !inJump) {
      ctrl.right = false; ctrl.left = false; ctrl._flipDone = false;
    } else {
      if (bike.air.time > 0.05 && bike.air.rot > th) ctrl._flipDone = true;
      ctrl.right = !ctrl._flipDone;
      ctrl.left = false;
    }
  };
}

function run(idx, opts = {}) {
  const res = simulate(idx, Object.assign({ maxT: opts.maxT || 40, gas: opts.gas, ai: opts.ai === null ? undefined : (opts.ai || makeAI(opts)) }, opts));
  return res;
}

function report(idx, label, res) {
  const crashes = (res.crashes || []).map(c => c.reason + '@' + c.x + (c.t !== undefined ? '@t' + (+c.t).toFixed(2) : '')).join(', ') || 'none';
  console.log(`L${idx + 1} ${label.padEnd(16)} fin=${res.finished} ride=${(+res.time).toFixed(2)} net=${res.finished ? (+res.net).toFixed(2) : '-'} flips=${res.flips} bonus=${res.bonus} crashes=[${crashes}] cp=${res.cpIdx}`);
}

module.exports = { layout, makeAI, run, report };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === 'layout') {
    const idxs = args[1] !== undefined ? [parseInt(args[1], 10)] : S.LEVEL_SPECS.map((_, i) => i);
    for (const i of idxs) console.log(JSON.stringify(layout(i), null, 1));
  } else {
    const idxs = args.length ? args.map(a => parseInt(a, 10)) : S.LEVEL_SPECS.map((_, i) => i);
    for (const i of idxs) {
      console.log('--- Level', i + 1, S.LEVEL_SPECS[i].name);
      console.log(JSON.stringify(layout(i), (k, v) => typeof v === 'number' ? +v.toFixed(0) : v));
      report(i, 'gas only', run(i, { ai: null, maxT: 30 }));
      report(i, 'clean no-flip', run(i, { flips: false }));
      report(i, 'flip bot', run(i, {}));
      for (const th of [5.0, 5.6, 6.2]) report(i, 'flip th ' + th, run(i, { th }));
    }
  }
}
