#!/usr/bin/env node
// Takes the pictures for the README and the store: the real extension on store/shots/page.html, in a headless
// Firefox with a throwaway profile (test/lib/firefox.js). Nothing reaches YouTube.
//
//   node store/shots/run.js stills   -> store/screenshots/*.png (1280x800) and assets/chip-*.png
//   node store/shots/run.js demo     -> frames for assets/demo.gif; then: python store/shots/gif.py <frames folder>
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { Firefox } = require('../../test/lib/firefox.js');

const ROOT = path.resolve(__dirname, '../..');
const what = process.argv[2] || 'stills';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nearlive-shots-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The extension as shipped, allowed on the local page too.
const addon = path.join(tmp, 'extension');
fs.cpSync(path.join(ROOT, 'extension'), addon, { recursive: true });
const mf = path.join(addon, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(mf, 'utf8'));
for (const cs of manifest.content_scripts) cs.matches.push('http://127.0.0.1/*');
fs.writeFileSync(mf, JSON.stringify(manifest));

// Ten minutes of silence, 8 kHz 8-bit mono, so that playing, seeking and speed are the browser's own.
function silence(n = 600 * 8000) {
  const b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
const wav = silence();
const server = http.createServer((req, res) => {
  if (!req.url.startsWith('/silence')) return void res.writeHead(200, { 'Content-Type': 'text/html' }).end(fs.readFileSync(path.join(__dirname, 'page.html')));
  const r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  const from = r ? +r[1] : 0, to = r && r[2] ? Math.min(+r[2], wav.length - 1) : wav.length - 1;
  res.writeHead(r ? 206 : 200, { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Content-Length': to - from + 1, ...(r && { 'Content-Range': `bytes ${from}-${to}/${wav.length}` }) });
  res.end(wav.subarray(from, to + 1));
});

const PAGE = /127\.0\.0\.1/;
let rdp;
const page = async (js) => JSON.parse(await rdp.inPage(PAGE, `(async () => JSON.stringify((await (${js})) ?? null))()`));
async function until(js, ms = 9000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await page(`!!(${js})`).catch(() => false)) return;
  throw new Error('never happened: ' + js);
}
// A part of the page (CSS px) as a PNG, `scale` times as big.
async function shot(file, [x, y, w, h], scale = 1) {
  fs.rmSync(file, { force: true });
  await rdp.chrome(`(async () => {
    const b = Services.wm.getMostRecentWindow('navigator:browser').gBrowser.selectedBrowser;
    const bmp = await b.browsingContext.currentWindowGlobal.drawSnapshot(new DOMRect(${x}, ${y}, ${w}, ${h}), ${scale}, 'black');
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    c.getContext('2d').drawImage(bmp, 0, 0);
    await IOUtils.write(${JSON.stringify(path.resolve(file))}, new Uint8Array(await (await c.convertToBlob()).arrayBuffer()), { tmpPath: ${JSON.stringify(path.resolve(file) + '.tmp')} });
  })()`);
  for (let i = 0; i < 100 && !fs.existsSync(file); i++) await sleep(30);
  if (!fs.existsSync(file)) throw new Error('no picture: ' + file);
}
const tone = (t) => `document.querySelector('.lcu-chip').dataset.tone === '${t}'`;
const open = async (url) => { await rdp.navigate(url, /./); await until("document.querySelector('.lcu-chip')?.getClientRects().length"); };

async function stills(url) {
  const S = path.join(ROOT, 'store/screenshots'), A = path.join(ROOT, 'assets');
  fs.mkdirSync(S, { recursive: true });
  const full = (name) => shot(path.join(S, name + '.png'), [0, 0, 1280, 720], 1);
  // The controls around LIVE and the chip, for the table in the README.
  const chip = async (name) => {
    await sleep(350); // (its colours fade)
    const r = await page("(() => { const a = document.querySelector('.ytp-live-badge').getBoundingClientRect(); const b = document.querySelector('.lcu-bar').getBoundingClientRect(); return [a.left - 6, a.top + 4, b.right - a.left + 16, 40]; })()");
    await shot(path.join(A, `chip-${name}.png`), r.map(Math.round), 2);
  };
  await open(url);
  await page('void Object.assign(shots.m, { latency: 14.2 })');
  await until(tone('busy') + ' && shots.rate() > 1');
  await chip('busy'); await full('1-catching-up');
  await page('void Object.assign(shots.m, { latency: 7.3, health: 1.2, frozen: true })');
  await until(tone('good'));
  await chip('good'); await full('2-as-close-as-it-gets');
  // The settings.
  await page("document.querySelector('.lcu-button').click()");
  await sleep(400); await page('document.activeElement.blur()'); await sleep(400);
  await full('3-settings');
  await page("document.querySelector('.lcu-panel .lcu-x').click()");
  // Rewound.
  await sleep(8500); // (seeks while a video starts don't count as the viewer's)
  await page('shots.m.health = null'); await page('shots.rewind(88)');
  await until(tone('hold')); await sleep(400);
  await chip('hold'); await full('4-rewound');
  await page('shots.m.behind = 28'); await page("document.querySelector('.lcu-chip-act').click()");
  await until(tone('busy') + " && /28s|27s/.test(document.querySelector('.lcu-chip').textContent)", 15000); // (the buffer's low point is over the last 10 s)
  await chip('dvr');
  // A stall, then Off.
  await page('void Object.assign(shots.m, { behind: 0, latency: 7.3, health: 1.2 })'); await sleep(3500);
  await page("shots.video.dispatchEvent(new Event('waiting'))"); await until(tone('bad')); await sleep(300);
  await chip('stall');
  await page("document.querySelector('.lcu-button').click()");
  await page("[...document.querySelectorAll('.lcu-panel [role=radio]')].find((b) => b.textContent === 'Off').click()");
  await page("document.querySelector('.lcu-panel .lcu-x').click()");
  await until(tone('off')); await sleep(300);
  await chip('off');
}

async function demo(url) {
  const dir = path.join(os.tmpdir(), 'nearlive-demo-frames');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  await open(url);
  await page('shots.demo()');
  await page('void Object.assign(shots.m, { latency: 19.2 })');
  const meta = []; const t0 = Date.now(); let n = 0;
  const frame = async (ms) => { const f = `f${String(n++).padStart(3, '0')}.png`; await shot(path.join(dir, f), [0, 0, 1280, 850], 1); meta.push([f, ms]); };
  const secs = () => (Date.now() - t0) / 1000;
  // Catching up, a frame a second.
  for (let i = 0; i < 52; i++) {
    const t = secs();
    await page(`shots.point(${t})`);
    await page(`shots.say('A live opens about 19 seconds behind', '${Math.round(t)} s in: ' + shots.m.latency.toFixed(1) + ' s behind real time, playing at ' + shots.rate().toFixed(2) + 'x')`);
    await frame(i === 0 ? 1200 : 110);
    await sleep(Math.max(0, (i + 1) * 1000 - (Date.now() - t0)));
  }
  await page("shots.say('Under a minute later: ' + shots.m.latency.toFixed(1) + ' s', 'It keeps trimming gently as it learns your connection')"); await frame(2200);
  await page('shots.rewind(88)'); await until(tone('hold')); await sleep(400);
  await page("shots.say('Rewind on purpose, and it waits', 'Press Catch up when you are ready')"); await frame(2600);
  await page("document.querySelector('.lcu-button').click()"); await sleep(400); await page('document.activeElement.blur()'); await sleep(200);
  await page("shots.say('The settings open on the player', 'Auto is the default; most people never need to change it')"); await frame(3200);
  fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify(meta));
  console.log('frames in', dir);
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const ff = new Firefox({ tmp });
  let bad = null;
  try {
    rdp = await ff.start();
    await rdp.installAddon(addon);
    await (what === 'demo' ? demo : stills)(`http://127.0.0.1:${server.address().port}/watch`);
  } catch (e) { bad = e; }
  ff.kill(); server.close(); await sleep(1000);
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
  if (bad) { console.error(bad); process.exit(1); }
  console.log('done'); process.exit(0);
})();
