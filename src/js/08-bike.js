/* ---------------- bike drawing entry (procedural, local-space) ----------------
   The selected machine comes from the garage (BIKE_ART, see 08b-bikes.js).
   This wrapper places the bike at its rigid-body pose, syncs the wheel centres
   and spin with the physics suspension, adds the additive light glows and the
   post-respawn blink, then asks BIKE_ART to paint the local-space artwork.
--------------------------------------------------------------- */
function drawBikeWorld(c, bike, t, opts) {
  const id = (opts && opts.styleId) || BIKE_ART.currentId();
  const s = BIKE_ART.styleOf(id);
  const isRival = !!(opts && opts.isRival);
  const compR = bike.rWheel.contact ? bike.rWheel.comp : 0;
  const compF = bike.fWheel.contact ? bike.fWheel.comp : 0;
  const speed = Math.hypot(bike.vx, bike.vy);
  const hx = s.bar[0] + 9, hy = s.bar[1] + 9;

  c.save();
  c.translate(bike.x, bike.y);
  c.rotate(bike.a);

  // invulnerability shimmer after respawn
  if (bike.invuln > 0 && Math.floor(t * 18) % 2 === 0) c.globalAlpha = 0.8;

  /* ----- headlight beam + lamp halo + tail glow (additive) ----- */
  c.save();
  c.globalCompositeOperation = 'lighter';
  if (!isRival) {
    const beam = c.createLinearGradient(hx, hy, hx + 250, hy);
    beam.addColorStop(0, 'rgba(255,231,150,.34)');
    beam.addColorStop(0.45, 'rgba(255,218,130,.12)');
    beam.addColorStop(1, 'rgba(255,218,130,0)');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(hx - 1, hy - 3);
    c.lineTo(hx + 250, hy - 86);
    c.lineTo(hx + 250, hy + 56);
    c.lineTo(hx - 1, hy + 2);
    c.closePath(); c.fill();
  }
  const halo = c.createRadialGradient(hx, hy, 0, hx, hy, isRival ? 16 : 24);
  halo.addColorStop(0, isRival ? 'rgba(255,240,180,.35)' : 'rgba(255,240,180,.6)');
  halo.addColorStop(0.45, 'rgba(255,222,130,.18)');
  halo.addColorStop(1, 'rgba(255,222,130,0)');
  c.fillStyle = halo; c.beginPath(); c.arc(hx, hy, isRival ? 16 : 24, 0, TAU); c.fill();
  const tail = c.createRadialGradient(-52, s.seat - 2, 0, -52, s.seat - 2, 22);
  tail.addColorStop(0, 'rgba(255,82,70,.4)'); tail.addColorStop(1, 'rgba(255,82,70,0)');
  c.fillStyle = tail; c.beginPath(); c.arc(-52, s.seat - 2, 22, 0, TAU); c.fill();
  if (bike.frostSlow > 0) {
    const chill = c.createRadialGradient(0, -14, 10, 0, -14, 68);
    chill.addColorStop(0, 'rgba(130,235,255,.32)');
    chill.addColorStop(0.6, 'rgba(90,210,255,.14)');
    chill.addColorStop(1, 'rgba(90,210,255,0)');
    c.fillStyle = chill; c.beginPath(); c.arc(0, -14, 68, 0, TAU); c.fill();
  }
  if (bike.rainbow > 0) {
    const hue = Math.round((t * 260) % 360);
    const aura = c.createRadialGradient(0, -14, 12, 0, -14, 78);
    aura.addColorStop(0, 'hsla(' + hue + ',95%,62%,0.42)');
    aura.addColorStop(0.55, 'hsla(' + ((hue + 120) % 360) + ',95%,58%,0.2)');
    aura.addColorStop(1, 'hsla(' + ((hue + 240) % 360) + ',95%,55%,0)');
    c.fillStyle = aura; c.beginPath(); c.arc(0, -14, 78, 0, TAU); c.fill();
  }
  c.restore();

  /* ----- the machine (art tracks the physics suspension + wheel spin) ----- */
  if (bike.rainbow > 0) {
    c.save();
    c.filter = 'hue-rotate(' + Math.round((t * 280) % 360) + 'deg) saturate(1.85)';
    BIKE_ART.drawLocal(c, id, {
      compR, compF,
      rotR: bike.rWheel.rot, rotF: bike.fWheel.rot,
      speed, time: t, grounded: false
    });
    c.restore();
  } else {
    BIKE_ART.drawLocal(c, id, {
      compR, compF,
      rotR: bike.rWheel.rot, rotF: bike.fWheel.rot,
      speed, time: t, grounded: false
    });
  }

  c.restore();
}
