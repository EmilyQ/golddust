'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const staticDir = path.join(root, 'src/static');
const nm = path.join(root, 'node_modules');

const x6Src = path.join(nm, '@antv/x6/dist/index.js');
const layoutSrc = path.join(nm, '@antv/layout/dist/layout.min.js');
const x6Css = path.join(nm, '@antv/x6/dist/index.css');

if (!fs.existsSync(x6Src)) {
  console.error('[bundle-diagram] missing @antv/x6 — run npm install');
  process.exit(1);
}
if (!fs.existsSync(layoutSrc)) {
  console.error('[bundle-diagram] missing @antv/layout — run npm install');
  process.exit(1);
}

fs.copyFileSync(x6Src, path.join(staticDir, 'x6.min.js'));
fs.copyFileSync(layoutSrc, path.join(staticDir, 'diagram-layout.min.js'));

const layoutBridge = `'use strict';
if (typeof window !== 'undefined' && window.layout && !window.AntVLayout) {
  window.AntVLayout = window.layout;
}
`;
fs.writeFileSync(path.join(staticDir, 'diagram-layout-bridge.js'), layoutBridge, 'utf8');

if (fs.existsSync(x6Css)) {
  const css = fs.readFileSync(x6Css, 'utf8');
  const target = path.join(staticDir, 'x6.css');
  fs.writeFileSync(target, css, 'utf8');
}

console.log('[bundle-diagram] copied x6.min.js and diagram-layout.min.js from vendor dist');