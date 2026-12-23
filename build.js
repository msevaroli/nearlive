#!/usr/bin/env node
// Builds live-catch-up.user.js, the userscript you install in Violentmonkey or Tampermonkey, from src/.
//
//   node build.js                      writes live-catch-up.user.js
//   node build.js --watch              rebuilds whenever a file in src/ changes
//   node build.js --update-url <url>   also sets @updateURL/@downloadURL, so the manager updates itself
//                                      from that address (for example a raw GitHub or Gist link)
//
// Bump VERSION when you change something: the manager only installs an update with a higher @version.
'use strict';
const fs = require('fs');
const path = require('path');

const VERSION = '2.3.0';

const ROOT = __dirname;
const OUT = path.join(ROOT, 'live-catch-up.user.js');
const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf('--' + name); return i < 0 ? null : argv[i + 1]; };
const UPDATE_URL = opt('update-url') || process.env.LCU_UPDATE_URL || '';

// Order matters: each file uses the ones before it (they share one scope), and main.js starts everything.
const PARTS = ['src/platform.js', 'src/i18n.js', 'src/settings.js', 'src/controller.js', 'src/ui.js', 'src/catchup.js', 'src/panel.js', 'src/main.js'];

function header() {
  const lines = [
    ['name', 'Live Catch-Up'],
    ['namespace', 'live-catch-up'],
    ['version', VERSION],
    ['description', 'Keeps YouTube live streams as close to real time as your connection allows: learns the smallest safe buffer, speeds up gently to close the gap, and shows your delay next to the LIVE badge.'],
    ['author', 'yudai-tiny-developer (original extension); userscript port'],
    ['license', 'MIT OR Apache-2.0'],
    ['match', 'https://www.youtube.com/*'],
    ['match', 'https://www.youtube-nocookie.com/embed/*'],
    ['exclude', 'https://www.youtube.com/live_chat*'],
    ['icon', 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'icons/48.png')).toString('base64')],
    ['run-at', 'document-start'],
    // No @noframes: like the original (all_frames), it also runs in embedded players on other sites.
    // main.js skips every other frame (live chat, YouTube's helper frames).
    //
    // The player's methods (getStatsForNerds, getProgressState…) live in the page's own JS world.
    // Violentmonkey reads @inject-into (auto = page, or its content sandbox if the page's CSP blocks that),
    // Tampermonkey reads @sandbox. In a Firefox sandbox the script reaches the player through unsafeWindow.
    ['inject-into', 'auto'],
    ['sandbox', 'JavaScript'],
    ['grant', 'GM_getValue'],
    ['grant', 'GM_setValue'],
    ['grant', 'GM_addValueChangeListener'],
    ['grant', 'GM_registerMenuCommand'],
    ['grant', 'GM_addStyle'],
    ['grant', 'GM_setClipboard'],
    ['grant', 'unsafeWindow'],
  ];
  if (UPDATE_URL) lines.push(['updateURL', UPDATE_URL], ['downloadURL', UPDATE_URL]);
  const w = Math.max(...lines.map(([k]) => k.length)) + 2;
  return ['// ==UserScript==', ...lines.map(([k, v]) => `// @${k.padEnd(w)}${v}`.trimEnd()), '// ==/UserScript==', ''].join('\n');
}

const NOTICE = `/*
 * Live Catch-Up, a userscript port of "YouTube Live Stream Latency Mitigator" (live-catch-up)
 * by yudai-tiny-developer: https://github.com/yudai-tiny-developer/live-catch-up
 *
 * Licensed under either of the MIT License or the Apache License, Version 2.0, at your option, like the
 * original. See LICENSE-MIT and LICENSE-APACHE next to this file. Changed from the original: rewritten as a
 * single userscript (GM_* storage, in-player settings panel, menu commands), see README.md for the list.
 */`;

function build() {
  const css = fs.readFileSync(path.join(ROOT, 'src/style.css'), 'utf8');
  const body = [
    NOTICE,
    '// Built by build.js from src/. Edit those files, not this one.',
    '(() => {',
    "'use strict';",
    `const LCU_CSS = ${JSON.stringify(css)};`,
    ...PARTS.map((p) => `\n// ---------------------------------------------------------------- ${p}\n` + fs.readFileSync(path.join(ROOT, p), 'utf8').trimEnd()),
    '})();',
  ].join('\n');
  fs.writeFileSync(OUT, header() + '\n' + body + '\n');
  console.log(`[build] ${path.relative(ROOT, OUT)}  v${VERSION}  ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB${UPDATE_URL ? '  updates from ' + UPDATE_URL : ''}`);
}

build();
if (argv.includes('--watch')) {
  let t = null;
  fs.watch(path.join(ROOT, 'src'), () => { clearTimeout(t); t = setTimeout(() => { try { build(); } catch (err) { console.error('[build]', err.message); } }, 150); });
  console.log('[build] watching src/ …');
}
