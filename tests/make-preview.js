// Temporary responsive preview generator: node tests/make-preview.js <w> <h> <action> <bike>
const fs = require('fs');
const path = require('path');
const [w = '390', h = '844', action = 'menu', bike = 'enduro'] = process.argv.slice(2);
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const escaped = html.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const actionJs = {
  menu: '',
  garage: 'F.openGarage();',
  levels: 'F.showLevels();',
  play: `F.selectBike(${JSON.stringify(bike)}); F.startLevel(0); F.freeze(true); const G = F.Game; G.keys.up = true; for (let i = 0; i < 240 * 1.8; i++) { stepGame(FIXED_DT); fxUpdate(FIXED_DT); updateCamera(cam, G.bike, G.level, FIXED_DT, { anchor: 0.42, lookMul: 0.9 }); } G.keys.up = false; drawScene(2.5, { level: G.level, bike: G.bike, cpIdx: G.cpIdx, fade: 0 }); updateHud(true); hideToast(); hideMsg();`
}[action] || '';
const wrapper = `<!doctype html><html><head><meta charset="utf-8"><title>preview</title>
<style>html,body{margin:0;background:#02060f;height:100%;overflow:hidden}iframe{position:absolute;left:0;top:0;border:0;background:#07162d}#err{position:absolute;left:${Number(w) + 20}px;top:16px;color:#f88;font:13px monospace;white-space:pre-wrap;max-width:${Math.max(300, 1296 - Number(w) - 40)}px}</style></head>
<body><iframe id="f" width="${Number(w)}" height="${Number(h)}" srcdoc="${escaped}"></iframe><div id="err"></div>
<script>
const f = document.getElementById('f');
function run() {
  try {
    const win = f.contentWindow, doc = win.document;
    win.addEventListener('error', (e) => { document.getElementById('err').textContent += 'ERR ' + e.message + '\\n'; });
    if (${JSON.stringify(action)} === 'play' || ${JSON.stringify(action)} === 'garage') doc.body.classList.add('touch-mode');
    const F = win.__frost;
    if (!F) throw new Error('no __frost');
    win.eval('const F = window.__frost;' + ${JSON.stringify(actionJs)});
    document.getElementById('err').textContent += 'OK ' + ${JSON.stringify(action)} + ' ' + ${JSON.stringify(bike)};
  } catch (e) { document.getElementById('err').textContent += 'EX ' + (e && e.stack || e); }
}
if (f.contentDocument && f.contentDocument.readyState === 'complete' && f.contentWindow.__frost) run();
else f.addEventListener('load', run);
</script></body></html>`;
fs.writeFileSync(path.join(__dirname, 'preview-bikes.html'), wrapper);
console.log('wrote', w, h, action, bike);
