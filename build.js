// Frost Rider build: concatenates src/ modules into a single self-contained index.html
const fs = require('fs');
const path = require('path');

const root = __dirname;
const src = path.join(root, 'src');
const jsDir = path.join(src, 'js');

const order = fs.readdirSync(jsDir)
  .filter((f) => f.endsWith('.js'))
  .sort((a, b) => a.localeCompare(b, 'en'));

let js = '';
for (const f of order) {
  const code = fs.readFileSync(path.join(jsDir, f), 'utf8');
  js += '\n/* ==================== ' + f + ' ==================== */\n' + code + '\n';
}
// Guard against accidental closing script tags inside the source.
js = js.replace(/<\/script/gi, '<\\/script');

const css = fs.readFileSync(path.join(src, 'style.css'), 'utf8');
const template = fs.readFileSync(path.join(src, 'template.html'), 'utf8');

function inject(html, marker, payload) {
  const i = html.indexOf(marker);
  if (i < 0) throw new Error('Missing marker ' + marker);
  return html.slice(0, i) + payload + html.slice(i + marker.length);
}

let out = inject(template, '/*__CSS__*/', css);
out = inject(out, '/*__JS__*/', js);

const dest = path.join(root, 'index.html');
fs.writeFileSync(dest, out, 'utf8');
console.log('Built ' + dest + ' (' + (out.length / 1024).toFixed(1) + ' KB, ' + order.length + ' modules)');
console.log('Modules: ' + order.join(', '));
