/* ---------------- game flow, UI, input & main loop ---------------- */
var app = { onResize() {} };

const FIXED_DT = 1 / 240;
const ZERO_CTRL = { up: false, down: false, left: false, right: false };
const DEMO_CTRL = { up: true, down: false, left: false, right: false };

const el = {};
const Game = {
  screen: 'menu',
  phase: 'menu', // playing | crash | finish | paused | complete
  levelIdx: 0, spec: null, level: null, bike: null, rivals: [], santa: null, iceBalls: [], ev: null, hz: null,
  ctrl: { up: false, down: false, left: false, right: false },
  keys: Object.create(null),
  touch: { up: false, down: false, left: false, right: false },
  cpIdx: 0, time: 0, bonus: 0, flips: 0,
  crashLock: 0, crashKind: '', finishLock: 0, finishTime: 0, result: null,
  acc: 0, hudCache: {}, toastTimer: 0, msgTimer: 0, keyHintAt: 0
};

const Demo = { level: null, bike: null, ev: null, time: 0, fade: 0, phase: 'ride', acc: 0, cpIdx: 0 };

let menuTarget = 0;
let sceneT = 0;
let lastFrame = 0;

/* ---------------- helpers ---------------- */
function cacheDom() {
  el.app = $('app'); el.game = $('game');
  el.crashFlash = $('crashFlash'); el.finishFlash = $('finishFlash');
  el.screenMenu = $('screen-menu'); el.screenLevels = $('screen-levels'); el.screenHud = $('screen-hud');
  el.btnPlay = $('btn-play'); el.menuPlayKicker = $('menu-play-kicker'); el.menuPlayLabel = $('menu-play-label');
  el.btnLevels = $('btn-levels'); el.btnGarage = $('btn-garage'); el.btnLevelsGarage = $('btn-levels-garage'); el.overlayGarage = $('overlay-garage');
  el.bikeGrid = $('bikeGrid'); el.btnGarageClose = $('btn-garage-close');
  el.menuStars = $('menu-stars'); el.menuUnlocked = $('menu-unlocked');
  el.menuBest = $('menu-best'); el.menuHint = $('menuHint');
  el.btnLevelsBack = $('btn-levels-back'); el.levelsStars = $('levels-stars'); el.levelGrid = $('levelGrid');
  el.hudLevelNum = $('hud-level-num'); el.hudLevelName = $('hud-level-name'); el.hudBest = $('hud-best');
  el.hudPos = $('hud-pos'); el.hudPosVal = $('hud-pos-val');
  el.hudTimer = $('hud-timer'); el.hudProgressFill = $('hud-progress-fill'); el.hudProgressMarks = $('hud-progress-marks');
  el.hudProgressRivals = $('hud-progress-rivals'); el.hudProgressDot = $('hud-progress-dot'); el.hudBonus = $('hud-bonus'); el.btnPause = $('btn-pause');
  el.hudToast = $('hud-toast'); el.hudMsg = $('hud-msg'); el.keyHint = $('keyHint'); el.touchLayer = $('touchLayer');
  el.overlayPause = $('overlay-pause'); el.pauseSub = $('pauseSub'); el.pauseTime = $('pauseTime');
  el.pauseFlips = $('pauseFlips'); el.pauseBonus = $('pauseBonus');
  el.btnResume = $('btn-resume'); el.btnRestart = $('btn-restart'); el.btnPauseGarage = $('btn-pause-garage'); el.btnPauseLevels = $('btn-pause-levels');
  el.overlayComplete = $('overlay-complete'); el.completeRibbon = $('completeRibbon'); el.completeTitle = $('completeTitle');
  el.completeStars = $('completeStars'); el.completeNewBest = $('completeNewBest'); el.completeTime = $('completeTime');
  el.completeRide = $('completeRide'); el.completeBonus = $('completeBonus'); el.completeFinal = $('completeFinal');
  el.completeGoals = $('completeGoals'); el.btnNext = $('btn-next'); el.btnNextLabel = $('btn-next-label');
  el.btnCompleteRetry = $('btn-complete-retry'); el.btnCompleteGarage = $('btn-complete-garage'); el.btnCompleteLevels = $('btn-complete-levels');
  el.overlayLandscape = $('overlay-landscape'); el.btnLandscapeGo = $('btn-landscape-go'); el.btnLandscapeDismiss = $('btn-landscape-dismiss');
}

function pad2(n) { return String(n).padStart(2, '0'); }

function showToast(text, kind = '', dur = 1.8) {
  if (!text) { hideToast(); return; }
  el.hudToast.textContent = text;
  el.hudToast.className = 'toast show' + (kind ? ' ' + kind : '');
  clearTimeout(Game.toastTimer);
  Game.toastTimer = setTimeout(() => { el.hudToast.classList.remove('show'); }, dur * 1000);
}
function hideToast() {
  clearTimeout(Game.toastTimer);
  if (el.hudToast) el.hudToast.classList.remove('show');
}
function showMsg(text, kind = '', dur = 1.1) {
  el.hudMsg.textContent = text;
  el.hudMsg.className = 'hud-msg show' + (kind ? ' ' + kind : '');
  clearTimeout(Game.msgTimer);
  Game.msgTimer = setTimeout(() => { el.hudMsg.classList.remove('show'); }, dur * 1000);
}
function hideMsg() {
  clearTimeout(Game.msgTimer);
  if (el.hudMsg) el.hudMsg.classList.remove('show');
}
function flash(elName) {
  const n = el[elName];
  if (!n) return;
  n.classList.remove('flash');
  void n.offsetWidth;
  n.classList.add('flash');
}
function blurFocus() {
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (err) { /* ignore */ }
}

/* ---------------- sound ---------------- */
function applySoundUI() {
  document.body.classList.toggle('sound-off', !save.sound);
  AudioEngine.setEnabled(save.sound);
}
let landscapePromptDismissed = false;
function checkLandscapePrompt() {
  if (!el.overlayLandscape) return;
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const isPortrait = window.innerHeight > window.innerWidth;
  el.overlayLandscape.hidden = !(isTouch && isPortrait && !landscapePromptDismissed && window.innerWidth <= 920);
}
function applyLandscapeUI() {
  const active = !!(document.fullscreenElement || document.webkitFullscreenElement);
  $$('.js-landscape').forEach((btn) => btn.classList.toggle('is-landscape', active));
}
async function toggleLandscape() {
  const root = document.documentElement;
  const isFull = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (!isFull) {
    try {
      if (root.requestFullscreen) await root.requestFullscreen();
      else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      } else if (Game.screen === 'game') {
        showToast('ROTATE DEVICE FOR LANDSCAPE', '', 2.0);
      }
    } catch (err) {
      if (Game.screen === 'game') showToast('ROTATE DEVICE FOR LANDSCAPE', '', 2.0);
    }
  } else {
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
    } catch (err) { /* ignore */ }
  }
  applyLandscapeUI();
  onResize();
}
function bindLandscapeButtons() {
  $$('.js-landscape').forEach((btn) => {
    btn.addEventListener('click', () => {
      AudioEngine.resume();
      AudioEngine.sfx('click');
      toggleLandscape();
      try { btn.blur(); } catch (err) { /* ignore */ }
    });
  });
  document.addEventListener('fullscreenchange', applyLandscapeUI);
  document.addEventListener('webkitfullscreenchange', applyLandscapeUI);
  window.addEventListener('resize', checkLandscapePrompt);
  window.addEventListener('orientationchange', checkLandscapePrompt);
  if (el.btnLandscapeGo) {
    el.btnLandscapeGo.addEventListener('click', async () => {
      AudioEngine.resume();
      AudioEngine.sfx('click');
      await toggleLandscape();
      landscapePromptDismissed = true;
      checkLandscapePrompt();
    });
  }
  if (el.btnLandscapeDismiss) {
    el.btnLandscapeDismiss.addEventListener('click', () => {
      AudioEngine.resume();
      AudioEngine.sfx('click');
      landscapePromptDismissed = true;
      checkLandscapePrompt();
    });
  }
  applyLandscapeUI();
  checkLandscapePrompt();
}
function bindSoundButtons() {
  $$('.js-sound').forEach((btn) => {
    btn.addEventListener('click', () => {
      AudioEngine.resume();
      save.sound = !save.sound;
      applySoundUI();
      persistSave();
      AudioEngine.sfx('click');
      try { btn.blur(); } catch (err) { /* ignore */ }
    });
  });
}

/* ---------------- screens ---------------- */
function setScreen(name) {
  Game.screen = name;
  el.screenMenu.classList.toggle('active', name === 'menu');
  el.screenLevels.classList.toggle('active', name === 'levels');
  el.screenHud.classList.toggle('active', name === 'game');
}

function syncDemoCamera() {
  if (!Demo.level) return;
  resetCameraState();
  updateCamera(cam, Demo.bike, Demo.level, FIXED_DT, { anchor: 0.66, lookMul: 1.05 });
}

function refreshMenu() {
  let total = 0, best = null, cleared = 0;
  for (let i = 0; i < LEVEL_SPECS.length; i++) {
    const rec = save.levels[i];
    total += rec.stars;
    if (rec.best !== null) { cleared++; if (best === null || rec.best < best) best = rec.best; }
  }
  menuTarget = 0;
  let found = -1;
  for (let i = 0; i < save.unlocked && i < LEVEL_SPECS.length; i++) {
    if (save.levels[i].best === null) { found = i; break; }
  }
  if (found >= 0) menuTarget = found;
  else menuTarget = clamp(save.lastPlayed, 0, Math.max(0, save.unlocked - 1));
  const allDone = cleared >= LEVEL_SPECS.length;
  el.menuStars.textContent = total + ' / ' + (LEVEL_SPECS.length * 3);
  el.menuUnlocked.textContent = save.unlocked + ' / ' + LEVEL_SPECS.length;
  el.menuBest.textContent = best === null ? '--:--.--' : formatTime(best);
  el.menuPlayLabel.textContent = LEVEL_SPECS[menuTarget].name;
  const targetRec = save.levels[menuTarget];
  if (allDone) el.menuPlayKicker.textContent = 'GRAND PRIX COMPLETE \u00b7 RIDE AGAIN';
  else if (cleared === 0 && targetRec.best === null && menuTarget === 0) el.menuPlayKicker.textContent = 'START YOUR RIDE';
  else el.menuPlayKicker.textContent = targetRec.best === null ? 'CONTINUE RIDE' : 'RIDE AGAIN';
  if (el.btnGarage) {
    const bs = BIKE_ART.styleOf(save.bike);
    el.btnGarage.setAttribute('aria-label', 'Open garage, current bike: ' + bs.name);
    el.btnGarage.title = 'Garage \u00b7 ' + bs.name;
  }
}

function showMenu() {
  hideAllModals();
  Game.phase = 'menu';
  setScreen('menu');
  syncDemoCamera();
  refreshMenu();
  blurFocus();
}

function renderLevelCards() {
  let total = 0;
  let html = '';
  for (let i = 0; i < LEVEL_SPECS.length; i++) {
    const spec = LEVEL_SPECS[i];
    const rec = save.levels[i];
    total += rec.stars;
    const locked = i >= save.unlocked;
    const completed = rec.best !== null;
    const dots = Array.from({ length: 5 }, (_, k) => '<i' + (k < spec.difficulty ? ' class="on"' : '') + '></i>').join('');
    const stars = Array.from({ length: 3 }, (_, k) => '<span class="star' + (k < rec.stars ? ' on' : '') + '"></span>').join('');
    const aria = 'Trail ' + pad2(i + 1) + ' ' + spec.name + ', ' + spec.diffLabel + (locked ? ', locked' : completed ? ', completed' : '');
    html += '<button class="level-card' + (locked ? ' locked' : '') + (completed ? ' completed' : '') + '" type="button" data-level="' + i + '" data-diff="' + spec.difficulty + '" style="--i:' + i + '" aria-label="' + aria + '"' + (locked ? ' aria-disabled="true"' : '') + '>' +
      '<div class="card-thumb"><canvas width="480" height="270"></canvas></div>' +
      '<span class="card-num">TRAIL ' + pad2(i + 1) + '</span>' +
      '<span class="card-diff">' + spec.diffLabel + '</span>' +
      '<div class="card-body">' +
        '<div class="card-title"><h3>' + spec.name + '</h3><div class="diff-dots">' + dots + '</div></div>' +
        '<p>' + spec.blurb + '</p>' +
        '<div class="card-meta"><div class="stars">' + stars + '</div>' +
          '<div class="card-best"><small>BEST</small><b>' + (rec.best !== null ? formatTime(rec.best) : '--:--.--') + '</b></div></div>' +
      '</div>' +
      '<span class="card-cta" aria-hidden="true">' + SVG.arrow + '</span>' +
      (locked ? '<div class="card-lock">' + SVG.lock + '<b>' + spec.name + '</b><small>Finish Trail ' + pad2(i) + ' to unlock</small></div>' : '') +
    '</button>';
  }
  el.levelGrid.innerHTML = html;
  el.levelsStars.textContent = String(total);
  const canvases = $$('.card-thumb canvas', el.levelGrid);
  canvases.forEach((cv, i) => {
    try { drawLevelThumb(cv, LEVEL_SPECS[i]); } catch (err) { /* thumbnail is decorative */ }
  });
}

function showLevels() {
  hideAllModals();
  Game.phase = 'menu';
  setScreen('levels');
  syncDemoCamera();
  renderLevelCards();
  blurFocus();
}

function hideAllModals() {
  if (el.overlayPause) el.overlayPause.hidden = true;
  if (el.overlayComplete) el.overlayComplete.hidden = true;
  if (el.overlayGarage) el.overlayGarage.hidden = true;
  stopGarageAnim();
}

/* ---------------- garage: pick one of four machines ---------------- */
const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let garageAnimId = 0;

function drawGaragePreviews(t) {
  if (!el.bikeGrid) return;
  const cards = $$('.bike-card', el.bikeGrid);
  for (let i = 0; i < cards.length; i++) {
    const cv = cards[i].querySelector('canvas');
    if (cv) BIKE_ART.drawPreview(cv, cards[i].dataset.bike || 'enduro', t);
  }
}
function stopGarageAnim() {
  if (garageAnimId) { cancelAnimationFrame(garageAnimId); garageAnimId = 0; }
}
function garageAnimFrame(now) {
  if (!el.overlayGarage || el.overlayGarage.hidden) { garageAnimId = 0; return; }
  drawGaragePreviews(now / 1000);
  garageAnimId = requestAnimationFrame(garageAnimFrame);
}
function startGarageAnim() {
  stopGarageAnim();
  if (REDUCED_MOTION) { drawGaragePreviews(0.45); return; }
  garageAnimId = requestAnimationFrame(garageAnimFrame);
}
function renderBikeGrid() {
  const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const cur = BIKE_ART.currentId();
  el.bikeGrid.innerHTML = BIKE_ART.info().map((b) => {
    const on = b.id === cur;
    return '<button class="bike-card' + (on ? ' selected' : '') + '" type="button" data-bike="' + b.id + '"' +
      ' style="--bike:' + b.body + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + b.name + ' \u2014 ' + b.tagline + '">' +
      '<canvas width="480" height="234"></canvas>' +
      '<span class="bike-check" aria-hidden="true">' + check + '</span>' +
      '<b><i></i>' + b.name + '</b><small>' + b.tagline + '</small>' +
      '</button>';
  }).join('');
  drawGaragePreviews(0.45);
}
let garageReturnTo = 'menu';
function openGarage(returnTo) {
  garageReturnTo = returnTo || Game.screen || 'menu';
  hideAllModals();
  renderBikeGrid();
  el.overlayGarage.hidden = false;
  startGarageAnim();
  const sel = el.bikeGrid.querySelector('.bike-card.selected');
  if (sel) { try { sel.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
}
function closeGarage() {
  stopGarageAnim();
  if (el.overlayGarage) el.overlayGarage.hidden = true;
  blurFocus();
  if (garageReturnTo === 'pause' && el.overlayPause) el.overlayPause.hidden = false;
  else if (garageReturnTo === 'complete' && el.overlayComplete) el.overlayComplete.hidden = false;
  else refreshMenu();
}
function selectBike(id) {
  if (BIKE_IDS.indexOf(id) < 0) return;
  const changed = save.bike !== id;
  save.bike = id;
  BIKE_ART.setCurrent(id);
  if (changed) persistSave();
  const cards = $$('.bike-card', el.bikeGrid);
  for (const card of cards) {
    const on = card.dataset.bike === id;
    card.classList.toggle('selected', on);
    card.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  refreshMenu();
  return changed;
}

/* ---------------- HUD ---------------- */
function setupHud() {
  const idx = Game.levelIdx, spec = Game.spec, level = Game.level;
  el.hudLevelNum.textContent = pad2(idx + 1);
  el.hudLevelName.textContent = spec.name;
  const best = save.levels[idx].best;
  el.hudBest.textContent = best !== null ? formatTime(best) : '--:--.--';
  let marks = '';
  for (const cp of level.checkpoints) {
    if (cp.num === 0) continue;
    const p = clamp((cp.x - level.startX) / (level.finishX - level.startX), 0, 1) * 100;
    marks += '<i style="left:' + p.toFixed(2) + '%"></i>';
  }
  el.hudProgressMarks.innerHTML = marks;
  const hasRace = Game.rivals.length > 0;
  el.hudPos.hidden = !hasRace;
  el.hudProgressRivals.innerHTML = hasRace
    ? Game.rivals.map((r) => '<i style="background:' + r.color + '"></i>').join('')
    : '';
  Game.hudCache = { fill: -1, timer: '', bonus: -1, pos: '' };
  updateHud(true);
}

function formatOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function getRacePlace() {
  const rivals = Game.rivals;
  const total = 1 + rivals.length;
  let ahead = 0;
  const playerDone = Game.phase === 'finish' || Game.phase === 'complete';
  for (let i = 0; i < rivals.length; i++) {
    const r = rivals[i];
    if (playerDone) {
      if (r.finished && r.finishTime < Game.finishTime) ahead++;
    } else if (r.finished || r.bike.x > Game.bike.x) {
      ahead++;
    }
  }
  return { place: 1 + ahead, total };
}

function updateHud(force) {
  if (!Game.level || Game.screen !== 'game') return;
  const c = Game.hudCache;
  const net = Math.max(0, Game.time - Game.bonus);
  const tStr = formatTime(net);
  if (force || tStr !== c.timer) {
    el.hudTimer.textContent = tStr;
    c.timer = tStr;
  }
  const span = Game.level.finishX - Game.level.startX;
  const p = clamp((Game.bike.x - Game.level.startX) / span, 0, 1) * 100;
  if (force || !isFinite(c.fill) || Math.abs(p - c.fill) > 0.04) {
    el.hudProgressFill.style.width = p.toFixed(2) + '%';
    el.hudProgressDot.style.left = p.toFixed(2) + '%';
    c.fill = p;
  }
  if (Game.rivals.length > 0) {
    const dots = el.hudProgressRivals.children;
    for (let i = 0; i < Game.rivals.length; i++) {
      const rp = clamp((Game.rivals[i].bike.x - Game.level.startX) / span, 0, 1) * 100;
      if (dots[i]) dots[i].style.left = rp.toFixed(2) + '%';
    }
    const { place, total } = getRacePlace();
    const posStr = formatOrdinal(place) + ' / ' + total;
    if (force || posStr !== c.pos) {
      el.hudPosVal.textContent = posStr;
      c.pos = posStr;
    }
  }
  const b = Math.round(Game.bonus * 10) / 10;
  if (force || b !== c.bonus) {
    if (b > 0) {
      el.hudBonus.innerHTML = 'FLIP BONUS <b>+' + b.toFixed(1) + 's</b>';
      el.hudBonus.classList.add('show');
    } else {
      el.hudBonus.classList.remove('show');
    }
    c.bonus = b;
  }
}

/* ---------------- input ---------------- */
function clearInputs() {
  const k = Game.keys, tc = Game.touch;
  for (const key in k) k[key] = false;
  tc.up = tc.down = tc.left = tc.right = false;
  $$('.touch-btn.pressed').forEach((b) => b.classList.remove('pressed'));
}

function readInputs() {
  const k = Game.keys, tc = Game.touch, c = Game.ctrl;
  c.up = !!k.up || tc.up;
  c.down = !!k.down || tc.down;
  c.left = !!k.left || tc.left;
  c.right = !!k.right || tc.right;
  return c;
}

const KEY_TO_ACT = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right'
};

function bindKeyboard() {
  window.addEventListener('keydown', (e) => {
    const act = KEY_TO_ACT[e.code];
    if (act) {
      if (Game.screen === 'game' || Game.screen === 'menu') e.preventDefault();
      Game.keys[act] = true;
      AudioEngine.resume();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Escape' && el.overlayGarage && !el.overlayGarage.hidden) {
      AudioEngine.sfx('back');
      closeGarage();
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (Game.screen === 'game') {
        if (Game.phase === 'playing' || Game.phase === 'paused') { e.preventDefault(); togglePause(); }
      } else if (e.code === 'Escape' && Game.screen === 'levels') {
        AudioEngine.sfx('back');
        showMenu();
      }
    } else if (e.code === 'KeyR') {
      if (Game.screen === 'game' && Game.phase !== 'finish') {
        e.preventDefault();
        AudioEngine.resume();
        AudioEngine.sfx('click');
        startLevel(Game.levelIdx);
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    const act = KEY_TO_ACT[e.code];
    if (act) Game.keys[act] = false;
  });
  window.addEventListener('blur', () => {
    // release held keys; the game keeps running (devtools / alt-tab)
    for (const key in Game.keys) Game.keys[key] = false;
  });
}

function bindTouchControls() {
  $$('.touch-btn').forEach((btn) => {
    const act = btn.dataset.act;
    if (!act) return;
    const press = (e) => {
      e.preventDefault();
      if (e.pointerType === 'touch') document.body.classList.add('touch-mode');
      btn.classList.add('pressed');
      Game.touch[act] = true;
      AudioEngine.resume();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    };
    const release = () => {
      btn.classList.remove('pressed');
      Game.touch[act] = false;
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  window.addEventListener('touchstart', () => {
    document.body.classList.add('touch-mode');
    AudioEngine.resume();
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') document.body.classList.add('touch-mode');
    AudioEngine.resume();
  }, true);
}

function detectTouchMode() {
  try {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const noHover = window.matchMedia && window.matchMedia('(hover: none)').matches;
    if (coarse || noHover || (('ontouchstart' in window) && navigator.maxTouchPoints > 0)) {
      document.body.classList.add('touch-mode');
    }
  } catch (err) { /* ignore */ }
}

/* ---------------- AI rival racers (last level only) ---------------- */
function createRivals(level, spec) {
  const count = spec.racers | 0;
  if (count <= 0) return [];
  const currentId = BIKE_ART.currentId();
  const pool = BIKE_ART.order.filter((id) => id !== currentId);
  const cp0 = level.checkpoints[0];
  const rivals = [];
  for (let i = 0; i < count; i++) {
    const styleId = pool[i % pool.length];
    const spawnX = cp0.x + 35 + i * 40;
    const groundY = level.terrainYAt(spawnX);
    const bike = createBike(level, spawnX, groundY);
    const baseMul = 0.88 + i * 0.05;
    bike.vmaxMul = baseMul;
    rivals.push({
      tag: 'R' + (i + 1),
      styleId,
      color: BIKE_ART.styleOf(styleId).body,
      bike,
      ev: makePhysicsEvents(),
      cpIdx: 0,
      crashLock: 0,
      finished: false,
      finishTime: 0,
      baseMul,
      phase: i * 1.9
    });
  }
  return rivals;
}

function computeRivalCtrl(level, r, t) {
  const b = r.bike;
  if (r.finished) return { up: false, down: b.vx > 60, left: false, right: false };
  const lookX = b.x + clamp(b.vx * 0.1, 20, 90);
  const y1 = level.terrainYAt(lookX - 18);
  const y2 = level.terrainYAt(lookX + 18);
  const targetA = (y1 !== null && y2 !== null) ? clamp(Math.atan2(y2 - y1, 36), -0.52, 0.52) : 0;
  const diff = normAngle(targetA - b.a);
  let left = false, right = false;
  if (!b.ground || Math.abs(b.a) > 0.72) {
    left = diff < -0.07;
    right = diff > 0.07;
  }
  b.vmaxMul = r.baseMul + Math.sin(t * 0.9 + r.phase) * 0.03;
  return { up: true, down: false, left, right };
}

function stepRivals(level, dt) {
  const rivals = Game.rivals;
  for (let i = 0; i < rivals.length; i++) {
    const r = rivals[i];
    if (r.crashLock > 0) {
      r.crashLock -= dt;
      if (r.crashLock <= 0) {
        const cp = level.checkpoints[r.cpIdx];
        r.bike = createBike(level, cp.x, cp.groundY);
        r.bike.invuln = 0.75;
        r.bike.vmaxMul = r.baseMul;
      }
      continue;
    }
    const ctrl = computeRivalCtrl(level, r, Game.time);
    stepPhysics(level, r.bike, ctrl, dt, r.ev);
    if (r.ev.crash || r.bike.y > level.fallY) {
      r.crashLock = 0.85;
      continue;
    }
    while (r.cpIdx + 1 < level.checkpoints.length && r.bike.x >= level.checkpoints[r.cpIdx + 1].x) {
      r.cpIdx++;
    }
    if (!r.finished && r.bike.x >= level.finishX) {
      r.finished = true;
      r.finishTime = Game.time;
    }
  }
}

/* ---------------- gameplay ---------------- */
function startLevel(idx) {
  idx = clamp(idx | 0, 0, LEVEL_SPECS.length - 1);
  BIKE_ART.setCurrent(save.bike);
  const spec = LEVEL_SPECS[idx];
  const level = buildLevel(spec);
  hideAllModals();
  hideToast();
  hideMsg();
  blurFocus();

  Game.levelIdx = idx; Game.spec = spec; Game.level = level;
  Game.ev = makePhysicsEvents();
  Game.hz = makeHazardOut();
  resetAllHazards(level);
  const cp0 = level.checkpoints[0];
  Game.bike = createBike(level, cp0.x, cp0.groundY);
  Game.rivals = createRivals(level, spec);
  resetSanta();
  Game.cpIdx = 0; Game.time = 0; Game.bonus = 0; Game.flips = 0;
  Game.crashLock = 0; Game.crashKind = ''; Game.finishLock = 0; Game.finishTime = 0; Game.result = null;
  Game.acc = 0; Game.keyHintAt = 0;
  clearInputs();
  fxClear();
  resetCameraState();
  Game.phase = 'playing';
  setScreen('game');
  setupHud();
  updateCamera(cam, Game.bike, level, FIXED_DT, { anchor: 0.42, lookMul: 0.9 });

  el.keyHint.classList.remove('fade');
  AudioEngine.resume();
  AudioEngine.sfx('start');
  showMsg('GO!', 'go', 1.0);
  if (save.levels[idx].best === null && save.unlocked === 1 && idx === 0) showToast('HOLD GAS \u00b7 FLIPS SHAVE SECONDS', '', 2.6);
  else showToast('\u2605\u2605\u2605 TARGET ' + formatTime(spec.star3), '', 2.4);
}

function restartCurrent() {
  if (Game.screen !== 'game') return;
  startLevel(Game.levelIdx);
}

function onCheckpoint() {
  AudioEngine.sfx('checkpoint');
  spawnCheckpointBurst(Game.bike);
  addFloatText(Game.bike.x, Game.bike.y - 102, 'CHECKPOINT ' + Game.cpIdx, '#9ff6ec', 16, 1.25);
  showToast('CHECKPOINT ' + Game.cpIdx + ' REACHED', '', 1.35);
  cam.shake = Math.max(cam.shake, 0.12);
}

function crashTip(kind) {
  if (kind === 'icicle') return 'ICICLES DROP WHEN TRIGGERED \u2014 BRAKE OR RACE PAST!';
  if (kind === 'head') return 'MIND YOUR HELMET \u2014 LAND STRAIGHT AND TILT BACK TO SAVE IT!';
  if (kind === 'fall') return 'DON\u2019T FALL INTO THE GORGE!';
  return 'SHAKE IT OFF \u2014 BACK TO THE LAST CHECKPOINT';
}

function beginCrash(kind) {
  if (Game.phase !== 'playing') return;
  Game.phase = 'crash';
  Game.crashLock = 1.05;
  Game.crashKind = kind || 'head';
  cam.shake = 1.0;
  AudioEngine.sfx('crash');
  spawnCrashBurst(Game.bike, Game.crashKind);
  flash('crashFlash');
  const big = kind === 'icicle' ? 'ICED!' : kind === 'fall' ? 'WHOOPS!' : 'OOF!';
  showMsg(big, 'crash', 1.0);
  showToast(crashTip(Game.crashKind), 'warn', 2.0);
}

function respawnAtCheckpoint() {
  const cp = Game.level.checkpoints[Game.cpIdx];
  Game.bike = createBike(Game.level, cp.x, cp.groundY);
  Game.bike.invuln = 0.72;
  resetHazardsAfter(Game.level, cp.x);
  resetSanta();
  Game.phase = 'playing';
  Game.crashLock = 0; Game.crashKind = '';
  Game.acc = 0;
  resetCameraState();
  updateCamera(cam, Game.bike, Game.level, FIXED_DT, { anchor: 0.42, lookMul: 0.9 });
  spawnCheckpointBurst(Game.bike);
  showMsg('GO!', 'go', 0.85);
  AudioEngine.sfx('checkpoint');
}

function handlePhysicsEvents(ev) {
  const bike = Game.bike;
  if (ev.flips > 0) {
    Game.flips += ev.flips;
    Game.bonus += 1.5 * ev.flips;
    const label = (ev.flipDir === 'front' ? 'FRONT FLIP' : 'BACK FLIP') + (ev.flips > 1 ? ' \u00d7' + ev.flips : '');
    const gain = (ev.flips * 1.5).toFixed(1);
    addFloatText(bike.x, bike.y - 98, label + '  +' + gain + 's', '#ffe27a', 19, 1.45);
    showToast(label + '!  +' + gain + 's BONUS', 'gold', 1.65);
    AudioEngine.sfx('flip');
    spawnFlipSparkles(bike);
    cam.shake = Math.max(cam.shake, 0.22);
  }
  if (ev.launched) AudioEngine.sfx('jump');
  if (ev.landed) {
    const imp = ev.landImpact || 0;
    AudioEngine.sfx('land');
    spawnLandPuff(bike, imp);
    if (imp > 250) cam.shake = Math.max(cam.shake, clamp(imp / 1500, 0.18, 0.8));
    if (ev.airTime > 0.85 && ev.flips === 0) addFloatText(bike.x, bike.y - 90, 'BIG AIR  ' + ev.airTime.toFixed(1) + 's', '#bff4ff', 16, 1.1);
  }
}

function spawnWoodChips(br, plank) {
  const w = (br.x1 - br.x0) / br.n;
  const u = (plank + 0.5) / br.n;
  const x = lerp(br.x0, br.x1, u), y = lerp(br.y0, br.y1, u) + 2;
  for (let i = 0; i < 8; i++) {
    addParticle({
      kind: 'wood', x: x + rand(-10, 10), y: y + rand(-4, 2), vx: rand(-110, 110), vy: -rand(40, 220),
      g: 1300, life: rand(0.4, 0.8), size: rand(3, 6), col: i % 2 ? '#b77c4e' : '#d6a26d',
      rot: rand(0, TAU), vr: rand(-8, 8), alpha: 1
    });
  }
  addParticle({ kind: 'puff', x, y, vx: 0, vy: -30, life: 0.45, size: 8, col: '#eaf4ff', alpha: 0.5 });
}

function handleHazardEvents(events, quiet) {
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e.type === 'bridgeCreak') {
      AudioEngine.sfx('creak');
      if (!quiet) {
        showToast('FROZEN BRIDGE \u2014 DON\u2019T STOP!', 'warn', 1.9);
        cam.shake = Math.max(cam.shake, 0.25);
      }
    } else if (e.type === 'crack') {
      AudioEngine.sfx('crack');
      spawnWoodChips(e.br, e.plank);
      cam.shake = Math.max(cam.shake, 0.22);
    } else if (e.type === 'icicleShake') {
      AudioEngine.sfx('creak');
      if (!quiet) {
        showToast('ICICLE ABOVE! BRAKE OR DASH!', 'warn', 1.7);
        cam.shake = Math.max(cam.shake, 0.16);
      }
    } else if (e.type === 'icicleShatter') {
      AudioEngine.sfx('shatter');
      spawnIcicleShatter(e.x, e.groundY);
      cam.shake = Math.max(cam.shake, e.hit ? 0.85 : 0.35);
    } else if (e.type === 'bulbCollect') {
      AudioEngine.sfx('flip');
      spawnConfetti(e.bulb.x, e.bulb.y, 24, 150);
      addFloatText(e.bulb.x, e.bulb.y - 34, 'FULL COLOUR!', '#ffe27a', 18, 1.35);
      if (!quiet) showToast('COLOUR BULB! FULL COLOUR BIKE', 'gold', 1.8);
      cam.shake = Math.max(cam.shake, 0.2);
    }
  }
}

function beginFinish() {
  if (Game.phase !== 'playing') return;
  Game.phase = 'finish';
  Game.finishLock = 0.9;
  Game.finishTime = Game.time;
  cam.shake = Math.max(cam.shake, 0.45);
  AudioEngine.sfx('finish');
  flash('finishFlash');
  showMsg('FINISH!', 'go', 1.1);
  hideToast();
  spawnConfetti(Game.level.finishX + 22, Game.level.finishY - 150, 70, 170);
  spawnConfetti(Game.bike.x, Game.bike.y - 80, 26, 70);
}

function completeLevel() {
  const idx = Game.levelIdx, spec = Game.spec, rec = save.levels[idx];
  const ride = Game.finishTime;
  const bonus = Math.round(Game.bonus * 100) / 100;
  const final = Math.max(0.01, ride - bonus);
  const stars = final <= spec.star3 ? 3 : (final <= spec.star2 ? 2 : 1);
  const prevBest = rec.best;
  const prevStars = rec.stars;
  const prevUnlocked = save.unlocked;
  const isNewBest = prevBest === null || final < prevBest - 1e-9;
  if (isNewBest) rec.best = final;
  if (stars > rec.stars) rec.stars = stars;
  save.unlocked = Math.max(save.unlocked, Math.min(LEVEL_SPECS.length, idx + 2));
  save.lastPlayed = idx;
  persistSave();
  Game.result = { idx, ride, bonus, final, stars, isNewBest, prevBest, prevStars, prevUnlocked };
  Game.phase = 'complete';

  const last = idx >= LEVEL_SPECS.length - 1;
  const unlockedNew = save.unlocked > prevUnlocked && !last;
  let ribbon = last ? 'AURORA SUMMIT CONQUERED' : (unlockedNew ? 'TRAIL COMPLETE \u00b7 NEW TRAIL UNLOCKED' : 'TRAIL COMPLETE');
  if (Game.rivals.length > 0) {
    const { place, total } = getRacePlace();
    ribbon = 'FINISHED ' + formatOrdinal(place).toUpperCase() + ' / ' + total + ' \u00b7 ' + ribbon;
  }
  el.completeRibbon.textContent = ribbon;
  el.completeTitle.textContent = spec.name;

  const starEls = $$('.star', el.completeStars);
  starEls.forEach((s) => { s.classList.remove('on'); s.style.animationDelay = ''; });
  void el.completeStars.offsetWidth;
  starEls.forEach((s, i) => {
    if (i < stars) {
      s.style.animationDelay = (0.16 + i * 0.15) + 's';
      s.classList.add('on');
    }
  });

  el.completeNewBest.classList.toggle('show', isNewBest);
  el.completeNewBest.textContent = prevBest === null ? 'FIRST CLEAR!' : 'NEW BEST TIME!';
  el.completeTime.textContent = formatTime(final);
  el.completeRide.textContent = formatTime(ride);
  el.completeBonus.textContent = bonus > 0 ? '+' + bonus.toFixed(1) + 's' : '\u2014';
  el.completeFinal.textContent = formatTime(final);
  el.completeGoals.innerHTML =
    '<span><span class="star-ico on"></span>3\u2605 <b>' + formatTime(spec.star3) + '</b></span>' +
    '<span><span class="star-ico on"></span>2\u2605 <b>' + formatTime(spec.star2) + '</b></span>' +
    '<span><span class="star-ico on"></span>FINISH <b>1\u2605</b></span>';
  el.btnNextLabel.textContent = last ? 'ALL TRAILS' : 'NEXT: ' + LEVEL_SPECS[idx + 1].name.toUpperCase();

  // HUD shows the frozen final result beneath the modal
  Game.time = final; Game.bonus = 0;
  updateHud(true);
  hideMsg(); hideToast();
  el.overlayComplete.hidden = false;
}

function pauseGame() {
  if (Game.screen !== 'game' || Game.phase !== 'playing') return;
  Game.phase = 'paused';
  Game.acc = 0;
  el.pauseSub.textContent = 'Trail ' + pad2(Game.levelIdx + 1) + ' \u00b7 ' + Game.spec.name;
  el.pauseTime.textContent = formatTime(Game.time);
  el.pauseFlips.textContent = String(Game.flips);
  el.pauseBonus.textContent = Game.bonus > 0 ? '+' + Game.bonus.toFixed(1) + 's' : '\u2014';
  el.overlayPause.hidden = false;
  AudioEngine.sfx('click');
}

function resumeGame() {
  if (Game.screen !== 'game' || Game.phase !== 'paused') return;
  el.overlayPause.hidden = true;
  Game.phase = 'playing';
  Game.acc = 0;
  blurFocus();
  AudioEngine.resume();
}

function togglePause() {
  if (Game.screen !== 'game') return;
  if (Game.phase === 'playing') pauseGame();
  else if (Game.phase === 'paused') resumeGame();
}

/* ---------------- Santa Claus + ice balls ---------------- */
function resetSanta() {
  Game.santa = { active: false, cooldown: 2.8, x: 0, y: 0, baseY: 0, vx: 0, dir: -1, throwsLeft: 0, throwTimer: 0, phase: 0 };
  Game.iceBalls = [];
}

function stepSanta(level, bike, dt) {
  const s = Game.santa;
  if (!s) return;
  if (!s.active) {
    if (Game.phase === 'playing' && bike.x < level.finishX - 450) {
      s.cooldown -= dt;
      if (s.cooldown <= 0) {
        s.active = true;
        s.dir = -1;
        s.x = bike.x + 560;
        s.baseY = bike.y - 235;
        s.y = s.baseY;
        s.vx = bike.vx * 0.45 - 260;
        s.throwsLeft = 2;
        s.throwTimer = 0.45;
        s.phase = Math.random() * TAU;
      }
    }
  } else {
    s.phase += dt * 3.2;
    s.x += s.vx * dt;
    s.y = s.baseY + Math.sin(s.phase) * 18;
    if (s.throwsLeft > 0 && Game.phase === 'playing') {
      s.throwTimer -= dt;
      if (s.throwTimer <= 0) {
        const tx = bike.x + clamp(bike.vx * 0.55, 60, 260);
        const ty = level.terrainYAt(tx);
        const targetY = ty !== null ? ty - 18 : bike.y - 18;
        const g = 1100, flightT = 0.72;
        const vx = (tx - s.x) / flightT;
        const vy = (targetY - (s.y + 8) - 0.5 * g * flightT * flightT) / flightT;
        Game.iceBalls.push({
          x: s.x, y: s.y + 8, vx, vy, r: 14, rot: 0,
          vr: (Math.random() < 0.5 ? -1 : 1) * 7
        });
        s.throwsLeft--;
        s.throwTimer = 0.65;
      }
    }
    if (s.x < bike.x - 520) {
      s.active = false;
      s.cooldown = 5.5 + Math.random() * 3.0;
    }
  }

  const balls = Game.iceBalls;
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.vy += 1100 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.rot += b.vr * dt;

    if (Game.phase === 'playing' && bike.invuln <= 0) {
      const dx = b.x - bike.x, dy = b.y - (bike.y - 16);
      if (dx * dx + dy * dy <= 42 * 42) {
        bike.vx *= 0.42;
        bike.rWheel.spin *= 0.42;
        bike.fWheel.spin *= 0.42;
        bike.frostSlow = 2.4;
        spawnIcicleShatter(b.x, b.y);
        AudioEngine.sfx('shatter');
        addFloatText(bike.x, bike.y - 96, 'FROST HIT! -SPEED', '#8cf0ff', 17, 1.3);
        showToast('SANTA\u2019S ICE BALL! SPEED REDUCED', 'warn', 1.6);
        cam.shake = Math.max(cam.shake, 0.35);
        balls.splice(i, 1);
        continue;
      }
    }

    let hitRival = false;
    for (let j = 0; j < Game.rivals.length; j++) {
      const r = Game.rivals[j];
      if (r.crashLock > 0) continue;
      const dx = b.x - r.bike.x, dy = b.y - (r.bike.y - 16);
      if (dx * dx + dy * dy <= 40 * 40) {
        r.bike.vx *= 0.45;
        r.bike.rWheel.spin *= 0.45;
        r.bike.fWheel.spin *= 0.45;
        r.bike.frostSlow = 2.2;
        spawnIcicleShatter(b.x, b.y);
        balls.splice(i, 1);
        hitRival = true;
        break;
      }
    }
    if (hitRival) continue;

    const gy = level.terrainYAt(b.x);
    if ((gy !== null && b.y + b.r >= gy) || b.y > level.killY + 200) {
      if (gy !== null && b.y + b.r >= gy) spawnIcicleShatter(b.x, gy);
      balls.splice(i, 1);
    }
  }
}

function stepGame(dt) {
  const phase = Game.phase;
  if (phase !== 'playing' && phase !== 'crash' && phase !== 'finish') return;
  const level = Game.level, bike = Game.bike, ev = Game.ev;

  let ctrl = ZERO_CTRL;
  if (phase === 'playing') { ctrl = readInputs(); Game.time += dt; }
  else if (phase === 'crash') { Game.time += dt; }

  stepPhysics(level, bike, ctrl, dt, ev);
  if (Game.rivals.length > 0) stepRivals(level, dt);
  stepSanta(level, bike, dt);

  if (phase === 'playing') {
    updateHazards(level, bike, dt, Game.hz, {});
    handleHazardEvents(Game.hz.events, false);
    const crash = ev.crash || Game.hz.crash || null;
    if (crash) {
      beginCrash(crash);
      return;
    }
    handlePhysicsEvents(ev);
    let gotCp = false;
    while (Game.cpIdx + 1 < level.checkpoints.length && bike.x >= level.checkpoints[Game.cpIdx + 1].x) {
      Game.cpIdx++; gotCp = true;
    }
    if (gotCp) onCheckpoint();
    if (bike.x >= level.finishX) {
      beginFinish();
      return;
    }
    spawnSnowSpray(bike, dt, 1);
    if (bike.rainbow > 0 && Math.random() < dt * 26) {
      const h = Math.round((Game.time * 260) % 360);
      addParticle({
        kind: 'spark', x: bike.x - 24 + rand(-10, 10), y: bike.y - 12 + rand(-14, 14),
        vx: rand(-80, 40), vy: rand(-90, 20), g: 240, life: rand(0.28, 0.55),
        size: rand(3, 5.5), col: 'hsl(' + h + ',95%,62%)', alpha: 1
      });
    }
    Game.keyHintAt += dt;
    if (Game.keyHintAt > 7 && !el.keyHint.classList.contains('fade')) el.keyHint.classList.add('fade');
  } else if (phase === 'crash') {
    Game.crashLock -= dt;
    updateHazards(level, bike, dt, Game.hz, { noCrash: true });
    handleHazardEvents(Game.hz.events, true);
    spawnSnowSpray(bike, dt, 0.7);
    if (Game.crashLock <= 0) respawnAtCheckpoint();
  } else if (phase === 'finish') {
    Game.finishLock -= dt;
    if (Math.random() < dt * 24) spawnConfetti(level.finishX + 22, level.finishY - 150, 2, 160);
    spawnSnowSpray(bike, dt, 0.65);
    if (Game.finishLock <= 0) completeLevel();
  }
}

/* ---------------- attract-mode demo (menu background) ---------------- */
function resetDemoBike() {
  const lv = Demo.level;
  if (!lv) return;
  Demo.bike = createBike(lv, lv.checkpoints[0].x, lv.checkpoints[0].groundY);
  Demo.ev = makePhysicsEvents();
  Demo.phase = 'ride';
  Demo.fade = 1;
  Demo.acc = 0;
  Demo.time = 0;
  Demo.cpIdx = 0;
  resetAllHazards(lv);
  fxClear();
  resetCameraState();
  updateCamera(cam, Demo.bike, lv, FIXED_DT, { anchor: 0.66, lookMul: 1.05 });
}

function ensureDemo() {
  if (Demo.level) return;
  const spec = Object.assign({}, LEVEL_SPECS[0], { icicles: [] });
  Demo.level = buildLevel(spec);
  resetDemoBike();
}

function updateDemo(dt) {
  if (!Demo.level) return;
  const lv = Demo.level, b = Demo.bike, ev = Demo.ev;
  if (Demo.phase === 'ride') {
    Demo.fade = Math.max(0, Demo.fade - dt / 0.75);
    Demo.acc += dt;
    let guard = 0;
    while (Demo.acc >= FIXED_DT && guard++ < 32) {
      stepPhysics(lv, b, DEMO_CTRL, FIXED_DT, ev);
      Demo.acc -= FIXED_DT;
      Demo.time += FIXED_DT;
      if (ev.landed) spawnLandPuff(b, (ev.landImpact || 0) * 0.8);
      while (Demo.cpIdx + 1 < lv.checkpoints.length && b.x >= lv.checkpoints[Demo.cpIdx + 1].x) Demo.cpIdx++;
      if (b.x > lv.finishX + 40 || ev.crash || b.y > lv.killY || b.x < -240 || Demo.time > 22) {
        Demo.phase = 'out';
        break;
      }
    }
    if (guard >= 32) Demo.acc = 0;
  } else {
    Demo.fade = Math.min(1, Demo.fade + dt / 0.55);
    Demo.acc += dt;
    let guard = 0;
    while (Demo.acc >= FIXED_DT && guard++ < 32) {
      stepPhysics(lv, b, ZERO_CTRL, FIXED_DT, ev);
      Demo.acc -= FIXED_DT;
    }
    if (guard >= 32) Demo.acc = 0;
    if (Demo.fade >= 1) resetDemoBike();
  }
  spawnSnowSpray(Demo.bike, dt, 0.9);
  updateCamera(cam, Demo.bike, lv, dt, { anchor: 0.66, lookMul: 1.05 });
}

/* ---------------- audio mix ---------------- */
function updateAudio() {
  if (Game.screen === 'game' && Game.level) {
    const active = Game.phase === 'playing' || Game.phase === 'finish' || Game.phase === 'crash';
    const ratio = clamp(Math.abs(Game.bike.rWheel.spin * BIKE.wheelR) / BIKE.engineVmax, 0, 1.3);
    let throttle = 0;
    if (Game.phase === 'playing') throttle = (Game.keys.up || Game.touch.up) ? 1 : 0;
    AudioEngine.updateEngine({ active, ratio, throttle, grounded: Game.bike.ground });
  } else {
    AudioEngine.updateEngine({ active: false, ratio: 0, throttle: 0, grounded: true });
  }
}

/* ---------------- main loop ---------------- */
function frame(now) {
  requestAnimationFrame(frame);
  if (!lastFrame) lastFrame = now;
  let dt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (!(dt > 0)) dt = 0;
  if (dt > 0.1) dt = 0.1;
  // test/debug freeze hook (used for automated screenshots)
  if (window.__frostFrozen) { updateAudio(); return; }
  sceneT += dt;

  if (Game.screen === 'game' && Game.level) {
    const running = Game.phase === 'playing' || Game.phase === 'crash' || Game.phase === 'finish';
    if (running) {
      Game.acc += dt;
      let steps = 0;
      while (Game.acc >= FIXED_DT && steps < 48) {
        stepGame(FIXED_DT);
        Game.acc -= FIXED_DT;
        steps++;
        if (Game.phase === 'complete') { Game.acc = 0; break; }
      }
      if (steps >= 48) Game.acc = 0;
      fxUpdate(dt);
    }
    updateCamera(cam, Game.bike, Game.level, dt, { anchor: 0.42, lookMul: 0.9 });
    drawScene(sceneT, { level: Game.level, bike: Game.bike, cpIdx: Game.cpIdx, rivals: Game.rivals, santa: Game.santa, iceBalls: Game.iceBalls, fade: 0 });
    updateHud(false);
  } else if (Demo.level) {
    if (Game.screen === 'menu') {
      updateDemo(dt);
      fxUpdate(dt);
    }
    drawScene(sceneT, { level: Demo.level, bike: Demo.bike, cpIdx: Demo.cpIdx, fade: Demo.fade, attract: true });
  }
  updateAudio();
}

/* ---------------- event wiring ---------------- */
function bindUi() {
  el.btnPlay.addEventListener('click', () => {
    AudioEngine.resume();
    AudioEngine.sfx('click');
    startLevel(menuTarget);
  });
  el.btnLevels.addEventListener('click', () => {
    AudioEngine.resume();
    AudioEngine.sfx('click');
    showLevels();
  });
  el.btnGarage.addEventListener('click', () => {
    AudioEngine.resume();
    AudioEngine.sfx('click');
    openGarage('menu');
  });
  el.btnLevelsGarage.addEventListener('click', () => {
    AudioEngine.resume();
    AudioEngine.sfx('click');
    openGarage('levels');
  });
  el.bikeGrid.addEventListener('click', (e) => {
    const card = e.target.closest ? e.target.closest('.bike-card') : null;
    if (!card) return;
    AudioEngine.resume();
    AudioEngine.sfx('click');
    selectBike(card.dataset.bike);
  });
  el.btnGarageClose.addEventListener('click', () => {
    AudioEngine.sfx('click');
    closeGarage();
  });
  el.btnLevelsBack.addEventListener('click', () => {
    AudioEngine.sfx('back');
    showMenu();
  });
  el.levelGrid.addEventListener('click', (e) => {
    const card = e.target.closest ? e.target.closest('.level-card') : null;
    if (!card) return;
    const idx = parseInt(card.dataset.level, 10);
    if (!isFinite(idx)) return;
    if (card.classList.contains('locked')) {
      AudioEngine.resume();
      AudioEngine.sfx('back');
      if (card.animate) {
        try {
          card.animate([
            { transform: 'translateX(0)' }, { transform: 'translateX(-6px)' },
            { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }
          ], { duration: 280, easing: 'ease' });
        } catch (err) { /* ignore */ }
      }
      return;
    }
    AudioEngine.resume();
    AudioEngine.sfx('click');
    startLevel(idx);
  });
  el.btnPause.addEventListener('click', () => {
    AudioEngine.resume();
    togglePause();
  });
  el.btnResume.addEventListener('click', () => {
    AudioEngine.sfx('click');
    resumeGame();
  });
  el.btnRestart.addEventListener('click', () => {
    AudioEngine.resume();
    AudioEngine.sfx('click');
    startLevel(Game.levelIdx);
  });
  el.btnPauseGarage.addEventListener('click', () => {
    AudioEngine.sfx('click');
    openGarage('pause');
  });
  el.btnPauseLevels.addEventListener('click', () => {
    AudioEngine.sfx('back');
    showLevels();
  });
  el.btnNext.addEventListener('click', () => {
    AudioEngine.resume();
    AudioEngine.sfx('click');
    if (Game.levelIdx < LEVEL_SPECS.length - 1) startLevel(Game.levelIdx + 1);
    else showLevels();
  });
  el.btnCompleteRetry.addEventListener('click', () => {
    AudioEngine.resume();
    AudioEngine.sfx('click');
    startLevel(Game.levelIdx);
  });
  el.btnCompleteGarage.addEventListener('click', () => {
    AudioEngine.sfx('click');
    openGarage('complete');
  });
  el.btnCompleteLevels.addEventListener('click', () => {
    AudioEngine.sfx('back');
    showLevels();
  });
  bindSoundButtons();
  bindLandscapeButtons();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (Game.screen === 'game' && Game.phase === 'playing') pauseGame();
      clearInputs();
    } else {
      lastFrame = performance.now();
    }
  });
  window.addEventListener('resize', () => { resizeCanvas(); });
  window.addEventListener('orientationchange', () => { setTimeout(resizeCanvas, 140); });
}

function boot() {
  cacheDom();
  detectTouchMode();
  applySoundUI();
  BIKE_ART.setCurrent(save.bike);
  resizeCanvas();
  bindUi();
  bindKeyboard();
  bindTouchControls();
  ensureDemo();
  setScreen('menu');
  refreshMenu();
  lastFrame = performance.now();
  requestAnimationFrame(frame);

  // small debug / test hook
  window.__frost = {
    get Game() { return Game; },
    get Demo() { return Demo; },
    get save() { return save; },
    startLevel, showMenu, showLevels, pauseGame, resumeGame, completeLevel,
    openGarage, closeGarage, selectBike,
    freeze(v) { window.__frostFrozen = !!v; },
    LEVEL_SPECS, buildLevel, BIKE, fxClear, BIKE_ART
  };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
