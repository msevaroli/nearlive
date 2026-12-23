#!/usr/bin/env node
// Builds test/bundle.js: the built userscript wrapped together with gm-shim.js, so it runs in a YouTube tab
// that has no userscript manager. Paste it into the DevTools console (or a DevTools snippet) on a live stream.
// Settings then live in that page's localStorage under "gmtest:", and window.__lcuTest exposes the menu
// commands, the last clipboard write and remoteSet(key, value) to fake a change from another tab.
//
//   node build.js && node test/make-bundle.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'bundle.js');

const shim = fs.readFileSync(path.join(__dirname, 'gm-shim.js'), 'utf8');
const script = fs.readFileSync(path.join(ROOT, 'live-catch-up.user.js'), 'utf8');
fs.writeFileSync(OUT, `(function () {\n${shim}\n${script}\n})();\n`);
console.log('[test] wrote', path.relative(ROOT, OUT));
