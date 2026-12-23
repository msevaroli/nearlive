#!/usr/bin/env node
// End-to-end test of the extension in real Firefox, headless and on a throwaway profile. It installs a copy of
// extension/ that also runs on the local test server, opens a mock YouTube page (test/mock-youtube.html), sets the
// numbers its player reports, and checks what the extension does with them. Nothing reaches YouTube.
//
//   node test/run-ff.js [--only speed|panel|pages] [--headed] [--keep] [--firefox <path>] [--shot <file.png>]
//
//   --only   one part: the speed decisions, the settings (panel, toolbar, options page), or kinds of pages and frames
//
//   node test/run-ff.js --live <YouTube live stream> [--seconds 90] [--shot <file.png>]
//       Instead of the mock: opens a real stream (muted, signed out) with the extension exactly as shipped, prints
//       what it does every few seconds, and checks that the delay goes down.
//
// Exits 1 if any check fails.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { Firefox } = require('./lib/firefox.js');

const ROOT = path.resolve(__dirname, '..');
const EXT = path.join(ROOT, 'extension');
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i < 0 ? def : argv[i + 1]; };
const flag = (name) => argv.includes('--' + name);
const LIVE = opt('live');
const ONLY = opt('only', '');
if (!['', 'speed', 'panel', 'pages'].includes(ONLY)) { console.error('--only must be speed, panel or pages'); process.exit(2); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nearlive-test-'));
const log = (...a) => console.log('[run-ff]', ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function check(name, ok, detail) {
  results.push(!!ok);
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${detail != null ? '  — ' + JSON.stringify(detail) : ''}`);
}

// ---------------------------------------------------------------- the package itself
const manifest = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
function checkPackage() {
  check('asks for storage only', manifest.permissions.join() === 'storage' && !manifest.host_permissions && !manifest.optional_permissions, manifest.permissions);
  const named = [...manifest.content_scripts.flatMap((c) => [...c.js, ...(c.css || [])]), ...manifest.background.scripts, manifest.options_ui.page, ...Object.values(manifest.icons)];
  const missing = named.filter((f) => !fs.existsSync(path.join(EXT, f)));
  check('every file in the manifest exists', !missing.length, missing.length ? missing : undefined);
  const same = (f) => fs.readFileSync(path.join(ROOT, f)).equals(fs.readFileSync(path.join(EXT, f)));
  check('both licenses and the credit travel with the package', ['LICENSE-MIT', 'LICENSE-APACHE', 'NOTICE'].every(same));
}

// The copy that also runs on the test server.
function prepare() {
  const dir = path.join(tmp, 'extension');
  fs.cpSync(EXT, dir, { recursive: true });
  const m = JSON.parse(JSON.stringify(manifest));
  for (const cs of m.content_scripts) { cs.matches.push('http://127.0.0.1/*'); cs.exclude_matches.push('http://127.0.0.1/live_chat*'); }
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(m, null, 2));
  return dir;
}

// ---------------------------------------------------------------- test server
// Ten minutes of silence, 8 kHz 8-bit mono: a real media file, so playing, seeking and speed are the browser's own.
function silence(seconds) {
  const n = seconds * 8000;
  const b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
function serve() {
  const wav = silence(600);
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname === '/silence.wav') {
      const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
      const from = m ? Number(m[1]) : 0;
      const to = m && m[2] ? Math.min(Number(m[2]), wav.length - 1) : wav.length - 1;
      res.writeHead(m ? 206 : 200, { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Content-Length': to - from + 1, ...(m && { 'Content-Range': `bytes ${from}-${to}/${wav.length}` }) });
      res.end(wav.subarray(from, to + 1));
    } else if (pathname === '/favicon.ico') res.writeHead(404).end();
    else {
      res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
      res.end(fs.readFileSync(path.join(__dirname, 'mock-youtube.html')));
    }
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

// ---------------------------------------------------------------- driving Firefox
const WIN = "Services.wm.getMostRecentWindow('navigator:browser')";
const PAGE = /127\.0\.0\.1/;
const OPTIONS = /^moz-extension:/;
let rdp = null;
// Runs an expression in the page and returns its value.
const page = async (js, which = PAGE) => JSON.parse(await rdp.inPage(which, `(async () => JSON.stringify((await (${js})) ?? null))()`));
// Waits until the expression is true; false if it never is.
async function until(js, ms = 6000, which = PAGE) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) if (await page(`!!(${js})`, which).catch(() => false)) return true;
  return false;
}
// What the viewer sees, from the page.
const SEEN = `(() => {
  const on = (s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; };
  const text = (s) => (on(s) ? document.querySelector(s).textContent : null);
  const chip = document.querySelector('.lcu-chip');
  return { rate: document.querySelector('video').playbackRate, chip: text('.lcu-chip'), tone: chip && chip.dataset.tone, tip: chip && chip.title, act: on('.lcu-chip-act'), button: on('.lcu-button'), panel: on('.lcu-panel'), state: text('.lcu-state'), toast: text('.lcu-toast.lcu-show') };
})()`;
const seen = (which) => page(SEEN, which);
const set = (o) => page(`mock.set(${JSON.stringify(o)})`);
const click = (sel, which) => page(`document.querySelector(${JSON.stringify(sel)}).click()`, which);
async function open(url, which = PAGE) { await rdp.navigate(url, which); await until("document.readyState === 'complete'", 8000); }
// A picture of the tab in front.
async function shot(file) {
  const png = path.resolve(file);
  await rdp.chrome(`(async () => {
    const b = ${WIN}.gBrowser.selectedBrowser;
    const bmp = await b.browsingContext.currentWindowGlobal.drawSnapshot(null, 1, 'white');
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    c.getContext('2d').drawImage(bmp, 0, 0);
    await IOUtils.write(${JSON.stringify(png)}, new Uint8Array(await (await c.convertToBlob()).arrayBuffer()));
  })()`);
  for (let i = 0; i < 40 && !fs.existsSync(png); i++) await sleep(100);
  log(fs.existsSync(png) ? 'picture: ' + png : 'no picture came out');
}
const store = async () => page('browser.storage.local.get(null)', OPTIONS);

// ---------------------------------------------------------------- the mock
let s = null;
async function testSpeed(base) {
  // A normal video: nothing to see, nothing changed.
  await open(`${base}/watch?v=1&vod`, /./);
  await sleep(1500);
  s = await seen();
  check('a normal video: no chip, no button, normal speed', !s.chip && !s.button && s.rate === 1, { chip: s.chip, button: s.button, rate: s.rate });

  // Live, 10 s of buffer.
  await open(`${base}/watch?v=1`);
  check('the test video plays', await until('!mock.video.paused && mock.video.currentTime > 0.5'));
  check('live with buffer to spare: speeds up', await until('mock.video.playbackRate > 1'));
  s = await seen();
  check('the chip next to LIVE says so, and the player has its button', s.rate === 1.45 && /1\.45x · 12\.0s/.test(s.chip) && s.tone === 'busy' && s.button, s);
  check('the stylesheet is applied', await page("getComputedStyle(document.querySelector('.lcu-chip')).borderRadius === '12px'"));
  check('the chip sits right after the LIVE badge', await page("document.querySelector('.ytp-live-badge').nextElementSibling.classList.contains('lcu-bar')"));

  // Still loading: YouTube reports a delay of 0.
  await set({ latency: 0 });
  check('a delay of 0 is not shown as one', await until("/· --$/.test(document.querySelector('.lcu-chip').textContent)"), { chip: (await seen()).chip });

  // The buffer is down to the safety margin.
  await set({ health: 0.6, latency: 2.6 });
  check('buffer at the safety margin: back to normal speed at once', await until('mock.video.playbackRate === 1', 1500));
  await until("document.querySelector('.lcu-chip').dataset.tone === 'good'");
  s = await seen();
  check('the chip turns green with the delay', s.chip === '2.6s' && s.tone === 'good', { chip: s.chip, tone: s.tone });

  // A stall.
  await sleep(3500); // (right after a video starts, waiting is loading, not a stall)
  await set({ health: 10 });
  await until('mock.video.playbackRate > 1', 8000);
  await page("mock.video.dispatchEvent(new Event('waiting'))");
  s = await seen();
  check('a stall: normal speed at once', s.rate === 1, { rate: s.rate });
  check('…and the chip turns red', await until("document.querySelector('.lcu-chip').dataset.tone === 'bad'"));
  check('…and it speeds up again after a while', await until('mock.video.playbackRate > 1', 9000));

  // Behind live.
  await set({ atHead: false, seekableEnd: 5012 });
  check('12 s behind live: 1.3x', await until('mock.video.playbackRate === 1.3'), { rate: (await seen()).rate });
  await set({ seekableEnd: 5040 });
  check('40 s behind live: the top speed, 1.5x', await until('mock.video.playbackRate === 1.5'), { chip: (await seen()).chip });
  await set({ seekableEnd: 5100 });
  check('100 s behind live: jumps to live', await until('mock.log.jumps === 1 && mock.state.atHead'));

  // Rewinding on purpose.
  await page('new Promise((r) => { mock.video.currentTime = 100; mock.video.onseeked = () => r(1); })');
  await sleep(4000);
  await page("new Promise((r) => { mock.set({ atHead: false, seekableEnd: 5200 }); mock.video.currentTime -= 30; mock.video.onseeked = () => r(1); })");
  check('rewound on purpose: waits, with a Catch up button', await until("document.querySelector('.lcu-chip').dataset.tone === 'hold' && document.querySelector('.lcu-chip-act').getClientRects().length && mock.video.playbackRate === 1"), await seen());
  await sleep(1500);
  check('…and is not taken to live', await page('mock.log.jumps') === 1);
  const tall = await page("['.lcu-chip', '.lcu-chip-act'].map((s) => document.querySelector(s).getBoundingClientRect().height)");
  check('the Catch up button is as tall as the chip', tall.join() === '24,24', tall);
  await set({ current: 5000, seekableEnd: 5030 });
  await click('.lcu-chip-act');
  check('Catch up: speeds up again', await until('mock.video.playbackRate === 1.5'), await seen());

  // The same, at the worst moment: right as the extension looks at the player, before the browser's 'seeking' event.
  await set({ atHead: true });
  await sleep(1000);
  await page(`(() => {
    const rewind = (e) => {
      if (!JSON.parse(e.detail).stats) return;
      document.removeEventListener('nearlive:ask', rewind, true);
      mock.log.jumps = 0;
      mock.set({ atHead: false, current: 5000, seekableEnd: 5120 });
      mock.video.currentTime -= 30;
    };
    document.addEventListener('nearlive:ask', rewind, true);
  })()`);
  await sleep(1500);
  s = await seen();
  check('rewound just as it looks: waits there too', await page('mock.log.jumps') === 0 && s.tone === 'hold' && s.rate === 1, { jumps: await page('mock.log.jumps'), tone: s.tone, rate: s.rate });

  // The viewer's own speed.
  await set({ atHead: true, menuRate: 1.25 });
  await page('mock.video.playbackRate = 1.25');
  await sleep(1500);
  s = await seen();
  check("a speed picked in YouTube's menu is left alone", s.rate === 1.25 && s.tone === 'off', { rate: s.rate, tone: s.tone, chip: s.chip });
  await set({ menuRate: 1 });
  await page('mock.video.playbackRate = 1');
  await until('mock.video.playbackRate > 1');

}

async function testPanel(base, addon) {
  await open(`${base}/watch?v=1`, /./);
  await until('mock.video.playbackRate > 1');
  await sleep(4500); // (right after a video starts, waiting is loading, not a stall)
  await page("mock.video.dispatchEvent(new Event('waiting'))"); // a stall, for what it learns from it
  await until("document.querySelector('.lcu-chip').dataset.tone === 'bad'");
  await until("document.querySelector('.lcu-chip').dataset.tone === 'busy'", 12000);

  await page('Object.assign(mock.log, { keys: 0, clicks: 0 })');
  await click('.lcu-button');
  s = await seen();
  check('the player button opens the settings, with the status', s.panel && /Speeding up a little/.test(s.state), { panel: s.panel, state: s.state });
  check('the panel shows the name and version', await page("document.querySelector('.lcu-title').textContent + ' ' + document.querySelector('.lcu-credit').textContent")
    === `${manifest.name} Original extension by yudai-tiny-developer · v${manifest.version}`);
  if (opt('shot')) await shot(opt('shot'));
  const mode = (label, which) => page(`[...document.querySelectorAll('.lcu-panel [role=radio]')].find((b) => b.textContent === ${JSON.stringify(label)}).click()`, which);
  const current = (which) => page("document.querySelector('.lcu-panel [role=radio].lcu-on').textContent", which);
  await mode('Off');
  check('Off: normal speed at once, and it stays', (await seen()).rate === 1 && !(await until('mock.video.playbackRate !== 1', 1500)));
  await page("document.querySelector('.lcu-panel').dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }))");
  check("keys and clicks in the panel don't reach YouTube", await page('mock.log.keys + mock.log.clicks') === 0);
  await page("document.querySelector('#lcu-showCurrent').click()");
  await page("document.querySelector('.lcu-panel').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");
  check('Esc closes the panel', !(await seen()).panel);

  // Copying a link (headless Firefox keeps its own clipboard, apart from the computer's).
  if (!flag('headed')) {
    await until("document.querySelector('.lcu-elapsed').getClientRects().length");
    // A real click: a page may only write to the clipboard right after one.
    const js = "content.document.notifyUserGestureActivation(); content.document.querySelector('.lcu-elapsed').click();";
    await rdp.chrome(`(() => { const b = ${WIN}.gBrowser.selectedBrowser; b.focus(); b.messageManager.loadFrameScript('data:,' + encodeURIComponent(${JSON.stringify(js)}), false); })()`);
    const copied = await until("(document.querySelector('.lcu-toast.lcu-show') || {}).textContent === 'Copied!'", 2000);
    const text = await rdp.chrome(`(() => { try { const tr = Cc['@mozilla.org/widget/transferable;1'].createInstance(Ci.nsITransferable); tr.init(null); tr.addDataFlavor('text/plain');
      Services.clipboard.getData(tr, Ci.nsIClipboard.kGlobalClipboard); const o = {}; tr.getTransferData('text/plain', o); return o.value.QueryInterface(Ci.nsISupportsString).data; } catch (e) { return ''; } })()`);
    check('clicking the elapsed time copies a link to that moment', copied && text === 'https://www.youtube.com/watch?v=mocklive001&t=1h23m20s#\n1:23:20', { copied, text });
  }

  // The toolbar button, and the options page in a second tab.
  const toolbar = () => rdp.chrome(`(() => { const { ExtensionParent } = ChromeUtils.importESModule('resource://gre/modules/ExtensionParent.sys.mjs');
    ExtensionParent.apiManager.global.browserActionFor(WebExtensionPolicy.getByID(${JSON.stringify(addon.id)}).extension).triggerAction(${WIN}); })()`);
  await toolbar();
  check('the toolbar button opens the settings on the player', await until("document.querySelector('.lcu-panel').getClientRects().length"));
  await rdp.chrome(`(() => { const g = ${WIN}.gBrowser; g.addTrustedTab('about:blank'); g.tabContainer.selectedIndex = 1; })()`);
  await sleep(500);
  await toolbar();
  check('…and the options page when the tab is not YouTube', await until("document.querySelector('.lcu-panel').getClientRects().length", 8000, OPTIONS));
  s = await page("({ title: document.title, state: document.querySelector('.lcu-state').textContent, x: document.querySelector('.lcu-x').getClientRects().length })", OPTIONS);
  check('the options page shows the same settings', s.title === `${manifest.name} settings` && /not a live stream/.test(s.state) && !s.x && await current(OPTIONS) === 'Off', s);
  const kept = await store();
  check('settings and what a stall taught it are saved, and nothing else', Object.keys(kept).sort().join() === 'learnedMargin,mode,showCurrent' && kept.mode === 'off' && kept.learnedMargin.ultra.s >= 1, kept);
  await mode('Lowest delay', OPTIONS);
  check('a change there reaches the open YouTube tab at once', await until('mock.video.playbackRate > 1', 4000) && await current() === 'Lowest delay');
  await page("document.querySelector('#lcu-buffer').value = '999'; document.querySelector('#lcu-buffer').dispatchEvent(new Event('change'))".replace(/^(.*)$/, '(() => { $1 })()'), OPTIONS);
  check('numbers out of range are clamped', (await store()).buffer === 30, { buffer: (await store()).buffer });
  await page("browser.storage.local.set({ mode: 'evil', maxRate: 'x' })", OPTIONS);
  await sleep(400);
  check('a bad saved value falls back to the default', await current() === 'Auto');
  await rdp.chrome(`(() => { ${WIN}.gBrowser.tabContainer.selectedIndex = 0; })()`);

  check('no page errors', !(await page('mock.log.errors')).length);
}

async function testPages(base, addon) {
  // YouTube swaps the video without loading a page.
  await open(`${base}/watch?v=1`, /./);
  await until('mock.video.playbackRate > 1');
  await page("(() => { mock.set({ live: false, id: 'normalvideo' }); document.dispatchEvent(new Event('yt-navigate-finish')); })()");
  check('on to a normal video: normal speed, chip gone', await until("mock.video.playbackRate === 1 && !document.querySelector('.lcu-chip').getClientRects().length && !document.querySelector('.lcu-button').getClientRects().length", 3000));

  // A link to a moment means "watch from here".
  await open(`${base}/watch?v=1&t=90`);
  await sleep(2500);
  s = await seen();
  check('a link to a moment: no speeding up, no jump', s.rate === 1 && s.tone === 'hold' && await page('mock.log.jumps') === 0, { rate: s.rate, tone: s.tone });

  // Frames.
  await open(`${base}/watch?v=1&frames`);
  const inFrame = (name) => `document.querySelector('iframe[name^="${name}"]').contentDocument`;
  check('an embedded player gets it too', await until(`(() => { const d = ${inFrame('/embed/')}; const c = d.querySelector('.lcu-chip'); return c && c.getClientRects().length && d.querySelector('video').playbackRate > 1; })()`));
  check("the live chat and YouTube's other frames don't", !(await page(`!!(${inFrame('/live_chat')}.querySelector('.lcu-bar') || ${inFrame('/helper')}.querySelector('.lcu-bar'))`)));

  // The old userscript.
  await open(`${base}/watch?v=1&userscript`);
  await sleep(1500);
  check('steps aside where the userscript runs', !(await page("!!document.querySelector('.lcu-bar')")) && (await page('mock.video.playbackRate')) === 1);

  // Reloading (updating) the extension with the tab open.
  await open(`${base}/watch?v=1`);
  await until('mock.video.playbackRate > 1');
  await rdp.chrome(`(async () => { const { AddonManager } = ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs'); const a = await AddonManager.getAddonByID(${JSON.stringify(addon.id)}); await a.disable(); await a.enable(); })()`);
  await sleep(1500);
  await set({ latency: 7.7 });
  check('after an update, open tabs carry on with one chip', await until("document.querySelectorAll('.lcu-chip').length === 1 && /7\\.7s/.test(document.querySelector('.lcu-chip').textContent)"), { chips: await page("document.querySelectorAll('.lcu-chip').length") });
}

// ---------------------------------------------------------------- a real stream
async function testLive(url) {
  if (!/^https:\/\/www\.youtube\.com\//.test(url)) throw new Error('--live takes a https://www.youtube.com/ address');
  const YT = /youtube\.com/;
  await rdp.navigate(url, /./);
  const ready = await until("(() => { const c = document.querySelector('.lcu-chip'); return c && !c.hidden && document.querySelector('.lcu-bar').parentElement; })()", 45000, YT);
  check('the chip shows on a real stream', ready, ready ? undefined : await page("({ url: location.href, title: document.title, text: document.body.innerText.slice(0, 300) })", YT));
  if (!ready) return;
  const started = await until("parseFloat(document.getElementById('movie_player').getStatsForNerds().live_latency_secs) > 0", 45000, YT);
  check('the stream starts playing', started, started ? undefined : await page("(() => { const p = document.getElementById('movie_player'); const v = document.querySelector('video'); return { player: p.className, says: p.innerText.slice(0, 300), stats: p.getStatsForNerds(), paused: v.paused, readyState: v.readyState, at: v.currentTime, hidden: document.hidden }; })()", YT));
  if (!started) return;
  const delays = [];
  const rates = new Set();
  for (const end = Date.now() + Number(opt('seconds', 90)) * 1000; Date.now() < end; await sleep(5000)) {
    const s = await page(`({ ...${SEEN}, latency: parseFloat(document.getElementById('movie_player').getStatsForNerds().live_latency_secs), ad: document.getElementById('movie_player').classList.contains('ad-showing'), video: (({ paused, readyState, currentTime }) => ({ paused, readyState, currentTime }))(document.querySelector('video')) })`, YT);
    delays.push(s.latency); rates.add(s.rate);
    console.log(`    ${String(s.latency).padStart(6)}s  ${s.rate}x  ${s.tone}  ${(s.tip || '').split('\n').slice(1, 3).join(' | ')}${s.ad ? '  (ad)' : ''} ${JSON.stringify(s.video)}`);
  }
  check('it sped up', [...rates].some((r) => r > 1), [...rates]);
  const most = Math.max(...delays); // (the first reading can be 0, while the stream loads)
  check('the delay went down', delays.at(-1) < most, { from: most, to: delays.at(-1) });
  await click('.lcu-button', YT);
  await sleep(500);
  const where = await page("(() => { const p = document.querySelector('.lcu-panel').getBoundingClientRect(); const m = document.getElementById('movie_player').getBoundingClientRect(); return { panel: p.height, inside: p.top >= m.top && p.bottom <= m.bottom && p.right <= m.right }; })()", YT);
  check('the panel opens inside the player', where.panel > 100 && where.inside, where);
  if (opt('shot')) {
    await page("(() => { try { document.getElementById('movie_player').wakeUpControls(); } catch {} })()", YT); // (they hide by themselves)
    await sleep(400);
    await shot(opt('shot'));
  }
}

// ---------------------------------------------------------------- main
(async () => {
  let code = 1;
  const ff = new Firefox({ tmp, headed: flag('headed'), ...(opt('firefox') ? { binary: opt('firefox') } : {}) });
  try {
    checkPackage();
    const server = await serve();
    rdp = await ff.start();
    const addon = await rdp.installAddon(LIVE ? EXT : prepare());
    log('installed', manifest.name, manifest.version);
    await rdp.chrome(`${WIN}.focus()`);
    const base = `http://127.0.0.1:${server.address().port}`;
    if (LIVE) await testLive(LIVE);
    else for (const [part, run] of Object.entries({ speed: testSpeed, panel: testPanel, pages: testPages })) if (!ONLY || ONLY === part) await run(base, addon);
    server.close();
    const failed = results.filter((x) => !x).length;
    console.log(`\n${failed ? 'FAILED' : 'PASSED'}: ${results.length - failed}/${results.length} checks`);
    code = failed ? 1 : 0;
  } catch (err) {
    console.error('[run-ff] error:', err);
  } finally {
    if (!flag('keep')) {
      ff.kill();
      setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} }, 1500);
    }
    setTimeout(() => process.exit(code), 2000);
  }
})();
