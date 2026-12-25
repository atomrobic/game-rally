// Jump tuning harness
const { S, DT, simulate } = require('./sim2.js');

function jumpSpec(v) {
  return {
    id: 0, name: 'JumpTest', seed: 101, theme: 0,
    startX: 100, finishX: 6370, checkpoints: [1760, 3490, 5210, 5610], icicles: [], cabins: [],
    build(b) {
      b.flat(420); b.hill(340, -50); b.hill(330, 60); b.hill(300, -40); b.hill(320, 45); b.flat(130);
      b.ice(230, 24); b.flat(150); b.hill(290, -72); b.flat(100);
      b.kick(145, v.up1, v.slope1); b.gap(290, v.gap1); b.land(360, v.drop1, v.slope1); b.flat(160);
      b.whoops(310, v.whoop !== undefined ? v.whoop : 13, 2); b.flat(130); b.hill(250, -42); b.flat(120);
      b.kick(140, v.up2, v.slope2); b.gap(270, v.gap2); b.land(330, v.drop2, v.slope2); b.flat(235);
      b.gap(200, 0, { bridge: { life: 1.85, planks: 7 } }); b.flat(920);
    }
  };
}

function detailJump(spec, idx, fromX, toX) {
  const lv = S.buildLevel(spec);
  const b = S.createBike(lv, 100, 0), ev = S.makePhysicsEvents();
  let t = 0, out = [];
  for (let i = 0; i < 240 * 12; i++) {
    S.stepPhysics(lv, b, { up: true }, DT, ev);
    t += DT;
    if (ev.launched || ev.landed) out.push({ t: +t.toFixed(2), kind: ev.launched ? 'launch' : 'land', x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), a: +b.a.toFixed(2), w: +b.w.toFixed(2), airT: +ev.airTime.toFixed(2), rot: +ev.airRot.toFixed(2), impact: Math.round(ev.landImpact) });
    if (ev.crash) { out.push({ t: +t.toFixed(2), kind: 'CRASH', why: ev.crash, x: Math.round(b.x), y: Math.round(b.y), a: +b.a.toFixed(2) }); break; }
    if (b.x > toX) break;
  }
  return out;
}

function runGas(idx, maxT = 12) {
  const res = simulate(idx, { maxT });
  return res;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === 'grid') {
    for (const up1 of [50, 60, 70]) for (const slope1 of [0.45, 0.55, 0.62]) {
      const v = { up1, slope1, gap1: 170, drop1: 140, up2: up1, slope2: slope1, gap2: 160, drop2: 125, whoop: 10 };
      const spec = jumpSpec(v);
      const lv = S.buildLevel(spec);
      // A run stops shortly after jump 2 to isolate jumps
      const res = simulate(-1, { spec, level: lv, maxT: 10, stopOnCrash: false });
      console.log(JSON.stringify(v), 'fin', res.finished, 'crashes', res.crashes.map(c => c.reason + '@' + c.x).join(',') || 'none');
    }
  } else {
    const v = args.length ? JSON.parse(args[0]) : { up1: 60, slope1: 0.55, gap1: 170, drop1: 140, up2: 60, slope2: 0.55, gap2: 160, drop2: 125, whoop: 10 };
    for (const m of detailJump(jumpSpec(v), 0, 0, 6370)) console.log(m);
  }
}
module.exports = { jumpSpec, detailJump };
