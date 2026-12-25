/* ---------------- bike physics ----------------
   Rigid chassis (translation + rotation) with two ray-style sprung wheels.
   Each wheel also carries its own spin inertia, which lets engine torque and
   braking turn into traction at the contact patch (and into wheelspin on ice).
--------------------------------------------------- */
const GRAVITY = 1650;
const BIKE = {
  hardRear: { x: -45, y: 8 },
  hardFront: { x: 47, y: 8 },
  restLen: 22, travel: 22, wheelR: 19,
  invM: 1, invI: 1 / 1450,
  wheelInertia: 34, invIw: 1 / 34,
  springK: 178, dampC: 25, reboundC: 11, bottomK: 2400,
  engineTorque: 27000, engineVmax: 1180,
  brakeRear: 12500, brakeFront: 15000,
  reverseTorque: 8600, reverseVmax: 250,
  groundAlpha: 3.6, groundDamp: 3.2, groundMaxW: 11,
  airAlpha: 40, airDamp: 9.5, airSpinDamp: 0.25, airMaxW: 13,
  headLocal: { x: -2, y: -63 }, headR: 11.5
};
BIKE.restHeight = BIKE.hardRear.y + BIKE.restLen + BIKE.wheelR; // COM height above ground at rest

function makeWheel() {
  return { x: 0, y: 0, comp: 0, contact: false, rot: 0, spin: 0, mat: 'snow', nx: 0, ny: -1, slip: 0 };
}
function createBike(level, x, groundY, angle = 0) {
  const gy = groundY !== undefined && groundY !== null ? groundY : (level.terrainYAt(x) || 0);
  return {
    x, y: gy - BIKE.restHeight - 0.5, a: angle, vx: 0, vy: 0, w: 0,
    rWheel: makeWheel(), fWheel: makeWheel(),
    contR: false, contF: false, ground: true,
    air: { active: false, time: 0, rot: 0, lastA: angle },
    invuln: 0.25, prevVy: 0, frostSlow: 0, rainbow: 0
  };
}
function bikeLocal(bike, lx, ly) {
  const c = Math.cos(bike.a), s = Math.sin(bike.a);
  return { x: bike.x + lx * c - ly * s, y: bike.y + lx * s + ly * c };
}
function bikePointVel(bike, rx, ry) {
  return { x: bike.vx - bike.w * ry, y: bike.vy + bike.w * rx };
}

function makePhysicsEvents() {
  return { launched: false, landed: false, landImpact: 0, flips: 0, flipDir: '', airTime: 0, airRot: 0, crash: null, surface: 'snow', hardLand: false };
}

function solveWheel(level, bike, wh, hard, isRear, throttle, brake, sdx, sdy, dt) {
  const c = Math.cos(bike.a), s = Math.sin(bike.a);
  const hx = bike.x + hard.x * c - hard.y * s;
  const hy = bike.y + hard.x * s + hard.y * c;
  const ux = hx + sdx * BIKE.restLen, uy = hy + sdy * BIKE.restLen;
  wh.x = ux; wh.y = uy; wh.comp = 0; wh.contact = false; wh.mat = 'snow';
  const hit = hitCircle(level, ux, uy, BIKE.wheelR + 0.7);
  if (!hit) return false;

  const nx = hit.nx, ny = hit.ny;
  const axisDot = Math.max(0.32, nx * sdx + ny * sdy);
  const totalComp = hit.pen / axisDot;
  const comp = Math.min(BIKE.travel, Math.max(0, totalComp));
  const extra = Math.max(0, totalComp - BIKE.travel);
  const push = Math.min(hit.pen, BIKE.travel * axisDot);
  wh.x = ux + nx * push; wh.y = uy + ny * push;
  wh.comp = comp; wh.contact = true; wh.mat = hit.mat; wh.nx = nx; wh.ny = ny;
  const mat = MATERIALS[hit.mat] || MATERIALS.snow;

  // contact point (bottom of tire) and lever arm from the centre of mass
  const cpx = wh.x - nx * BIKE.wheelR, cpy = wh.y - ny * BIKE.wheelR;
  const rx = cpx - bike.x, ry = cpy - bike.y;

  // normal velocity before the normal impulse
  let vcx = bike.vx - bike.w * ry, vcy = bike.vy + bike.w * rx;
  const vn = vcx * nx + vcy * ny;

  // spring + damper (softer on rebound), plus a hard bottom-out bumper
  let Fn = BIKE.springK * comp + BIKE.bottomK * extra - (vn < 0 ? BIKE.dampC : BIKE.reboundC) * vn;
  if (Fn < 0) Fn = 0;
  const Jn = Fn * dt;
  bike.vx += nx * Jn; bike.vy += ny * Jn;
  bike.w += (rx * ny - ry * nx) * Jn * BIKE.invI;
  if (extra > 0.001) {
    const corr = extra * axisDot * 0.8;
    bike.x += nx * corr; bike.y += ny * corr;
  }

  // rolling resistance while coasting (acts on wheel spin; friction does the rest)
  if (!throttle && !brake) {
    wh.spin *= Math.exp(-(mat.roll / BIKE.wheelInertia) * dt);
  }

  // tangential friction: match tire-patch speed to the ground, within the traction circle
  const tx = -ny, ty = nx;
  vcx = bike.vx - bike.w * ry; vcy = bike.vy + bike.w * rx;
  const vct = vcx * tx + vcy * ty;
  const slip = vct - wh.spin * BIKE.wheelR;
  const rt = rx * ty - ry * tx;
  const invEff = BIKE.invM + rt * rt * BIKE.invI + BIKE.wheelR * BIKE.wheelR * BIKE.invIw;
  let Jt = -slip / invEff;
  const maxJ = mat.mu * Fn * dt;
  if (Jt > maxJ) Jt = maxJ; else if (Jt < -maxJ) Jt = -maxJ;
  bike.vx += tx * Jt; bike.vy += ty * Jt;
  bike.w += rt * Jt * BIKE.invI;
  wh.spin -= Jt * BIKE.wheelR * BIKE.invIw;
  if (wh.spin > 140) wh.spin = 140; else if (wh.spin < -140) wh.spin = -140;
  wh.slip = slip;
  return true;
}

function stepPhysics(level, bike, ctrl, dt, ev) {
  ev.launched = false; ev.landed = false; ev.landImpact = 0; ev.flips = 0; ev.flipDir = '';
  ev.airTime = 0; ev.airRot = 0; ev.crash = null; ev.hardLand = false;

  const c = Math.cos(bike.a), s = Math.sin(bike.a);
  const sdx = -s, sdy = c;
  const throttle = !!ctrl.up, brake = !!ctrl.down;
  const lean = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
  const wasGround = bike.ground;
  const prevA = bike.a, prevVy = bike.vy;

  if (bike.invuln > 0) bike.invuln -= dt;
  if (bike.frostSlow > 0) bike.frostSlow = Math.max(0, bike.frostSlow - dt);
  if (bike.rainbow > 0) bike.rainbow = Math.max(0, bike.rainbow - dt);

  // gravity + air drag
  bike.vy += GRAVITY * dt;
  const airSp = Math.hypot(bike.vx, bike.vy);
  bike.vx -= bike.vx * airSp * 0.00020 * dt;
  bike.vy -= bike.vy * airSp * 0.000085 * dt;

  // body lean / air rotation control
  if (lean !== 0) {
    if (wasGround) {
      bike.w += lean * BIKE.groundAlpha * dt;
    } else {
      bike.w += lean * BIKE.airAlpha * dt;
      bike.w *= Math.exp(-BIKE.airSpinDamp * dt);
    }
  } else {
    // letting go of tilt in mid-air stabilises the bike (arcade-friendly)
    bike.w *= Math.exp(-(wasGround ? BIKE.groundDamp : BIKE.airDamp) * dt);
  }
  const wMax = wasGround ? BIKE.groundMaxW : BIKE.airMaxW;
  bike.w = clamp(bike.w, -wMax, wMax);

  // wheel torques: drive, brake, reverse
  const fwdV = bike.vx * c + bike.vy * s;
  let torqueR = 0, torqueF = 0;
  if (throttle && !brake) {
    const frostMul = bike.frostSlow > 0 ? 0.58 : 1;
    const vmax = BIKE.engineVmax * (bike.vmaxMul || 1) * frostMul;
    const ratio = (bike.rWheel.spin * BIKE.wheelR) / vmax;
    torqueR += BIKE.engineTorque * frostMul * clamp(1 - ratio, -0.25, 1);
  }
  if (brake) {
    if (fwdV > 22 || throttle) {
      if (Math.abs(bike.rWheel.spin) > 0.4) torqueR -= sign(bike.rWheel.spin) * BIKE.brakeRear;
      if (Math.abs(bike.fWheel.spin) > 0.4) torqueF -= sign(bike.fWheel.spin) * BIKE.brakeFront;
    } else {
      const revRatio = (-bike.rWheel.spin * BIKE.wheelR) / BIKE.reverseVmax;
      torqueR -= BIKE.reverseTorque * clamp(1 - revRatio, 0, 1);
    }
  }
  // in the air wheels only feel light spin drag
  if (!wasGround) {
    torqueR -= bike.rWheel.spin * 0.28;
    torqueF -= bike.fWheel.spin * 0.28;
  }
  bike.rWheel.spin = clamp(bike.rWheel.spin + torqueR * BIKE.invIw * dt, -140, 140);
  bike.fWheel.spin = clamp(bike.fWheel.spin + torqueF * BIKE.invIw * dt, -140, 140);

  // integrate rigid body
  bike.x += bike.vx * dt;
  bike.y += bike.vy * dt;
  bike.a += bike.w * dt;

  // keep the centre of mass inside a sane simulation box (protects against runaway values)
  bike.vx = clamp(bike.vx, -2200, 2200);
  bike.vy = clamp(bike.vy, -2600, 2600);

  // solve both suspensions / contacts
  const cr = solveWheel(level, bike, bike.rWheel, BIKE.hardRear, true, throttle, brake, sdx, sdy, dt);
  const cf = solveWheel(level, bike, bike.fWheel, BIKE.hardFront, false, throttle, brake, sdx, sdy, dt);
  bike.contR = cr; bike.contF = cf;
  const newGround = cr || cf;
  bike.prevVy = prevVy;

  // spin the pretty wheels
  bike.rWheel.rot += bike.rWheel.spin * dt;
  bike.fWheel.rot += bike.fWheel.spin * dt;

  // launch / landing / flip bookkeeping
  const air = bike.air;
  if (!newGround) {
    if (wasGround) {
      air.active = true; air.time = dt; air.rot = normAngle(bike.a - prevA); air.lastA = bike.a;
      ev.launched = true;
    } else if (air.active) {
      air.rot += normAngle(bike.a - air.lastA); air.lastA = bike.a; air.time += dt;
    }
  } else {
    if (!wasGround && air.active) {
      ev.landed = true; ev.landImpact = Math.max(0, -prevVy); ev.airTime = air.time; ev.airRot = air.rot;
      ev.hardLand = prevVy > 760;
      if (air.time > 0.22) {
        const flips = Math.floor((Math.abs(air.rot) + 0.2) / TAU);
        if (flips > 0) { ev.flips = flips; ev.flipDir = air.rot > 0 ? 'front' : 'back'; }
      }
    }
    air.active = false; air.rot = 0; air.time = 0;
  }
  bike.ground = newGround;
  ev.surface = bike.rWheel.contact ? bike.rWheel.mat : bike.fWheel.mat;

  // rider head crash check + falling into an abyss
  if (!isFinite(bike.x) || !isFinite(bike.y) || !isFinite(bike.a)) {
    ev.crash = 'glitch';
  } else if (bike.invuln <= 0) {
    const hc = bikeLocal(bike, BIKE.headLocal.x, BIKE.headLocal.y);
    const headHit = hitCircle(level, hc.x, hc.y, BIKE.headR + 0.8);
    if (headHit) ev.crash = 'head';
    else if (bike.y > level.killY || bike.x < -260) ev.crash = 'fall';
  }
  return ev;
}
