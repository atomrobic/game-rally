'use strict';
/* ============================================================
   FROST RIDER — single-file HTML5 Canvas game
   Everything (art, physics, audio, levels) is generated in code.
   ============================================================ */
const TAU = Math.PI * 2;
const PI = Math.PI;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOut = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
const normAngle = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function hash1(x, seed = 0) { return hash2(x, 9173, seed); }

function formatTime(t, decimals = 2) {
  if (t === null || t === undefined || !isFinite(t)) return '--:--.--';
  t = Math.max(0, t);
  const totalCs = Math.round(t * 100);
  const cs = totalCs % 100;
  const totalS = Math.floor(totalCs / 100);
  const s = totalS % 60;
  const m = Math.floor(totalS / 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(cs).padStart(2, '0');
}
function formatShort(t) {
  if (t === null || t === undefined) return '--:--.--';
  const totalCs = Math.round(Math.max(0, t) * 100);
  return Math.floor(totalCs / 6000) + ':' + String(Math.floor(totalCs / 100) % 60).padStart(2, '0') + '.' + String(totalCs % 100).padStart(2, '0');
}

const $ = (sel, root = document) => root.querySelector(/^[#.\[]/.test(sel) ? sel : '#' + sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ---------------- persistence ---------------- */
const SAVE_KEY = 'frostRider.save.v1';
const BIKE_IDS = ['enduro', 'sport', 'chopper', 'monster'];
function defaultSave() {
  return {
    version: 1,
    unlocked: 1,
    sound: true,
    bike: 'enduro',
    lastPlayed: 0,
    levels: Array.from({ length: 5 }, () => ({ best: null, stars: 0 }))
  };
}
function loadSave() {
  const base = defaultSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return base;
    base.sound = data.sound !== false;
    base.bike = (typeof data.bike === 'string' && BIKE_IDS.indexOf(data.bike) >= 0) ? data.bike : 'enduro';
    base.unlocked = clamp(parseInt(data.unlocked, 10) || 1, 1, 5);
    base.lastPlayed = clamp(parseInt(data.lastPlayed, 10) || 0, 0, 4);
    if (Array.isArray(data.levels)) {
      for (let i = 0; i < 5; i++) {
        const rec = data.levels[i];
        if (rec && typeof rec === 'object') {
          const best = Number(rec.best);
          base.levels[i].best = isFinite(best) && best > 0 ? best : null;
          base.levels[i].stars = clamp(parseInt(rec.stars, 10) || 0, 0, 3);
        }
      }
    }
    // repair inconsistencies
    base.unlocked = Math.max(base.unlocked, 1);
    for (let i = 0; i < 4; i++) {
      const rec = base.levels[i];
      if (rec.best !== null || rec.stars > 0) base.unlocked = Math.max(base.unlocked, Math.min(5, i + 2));
    }
  } catch (err) { /* private mode / corrupt data: use defaults */ }
  return base;
}
let save = loadSave();
function persistSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* ignore */ }
}

/* small inline SVG helper for cards */
const SVG = {
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.4"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  star: '<span class="star"></span>'
};
