#!/usr/bin/env node
// The parts of the addons.mozilla.org listing that signing doesn't cover.
//   node scripts/listing.js          shows the listing, its pictures and its versions
//   node scripts/listing.js update   sets the icon and the privacy policy, and adds the pictures if it has none
// Uses the same API key as sign.ps1.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const id = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension/manifest.json'), 'utf8')).browser_specific_settings.gecko.id;
const key = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.amo-api-key.json'), 'utf8').replace(/^\uFEFF/, ''));
const API = `https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(id)}/`;
const PICTURES = [
  ['1-catching-up', 'Nearlive plays slightly faster until you are close to real time'],
  ['2-as-close-as-it-gets', 'Green: as close to real time as your connection allows'],
  ['4-rewound', 'Rewind on purpose, and it waits until you press Catch up'],
  ['3-settings', 'The settings open on the player'],
];

const b64 = (x) => Buffer.from(x).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64('{"alg":"HS256","typ":"JWT"}')}.${b64(JSON.stringify({ iss: key.issuer, jti: crypto.randomUUID(), iat: now, exp: now + 120 }))}`;
  return `${body}.${crypto.createHmac('sha256', key.secret).update(body).digest('base64url')}`;
}
async function call(method, where, data) {
  const json = data && !(data instanceof FormData);
  const res = await fetch(API + where, { method, headers: { Authorization: 'JWT ' + token(), ...(json && { 'Content-Type': 'application/json' }) }, body: json ? JSON.stringify(data) : data });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${where || 'add-on'}: ${res.status} ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : null;
}
const file = (f) => new File([fs.readFileSync(path.join(ROOT, f))], path.basename(f), { type: 'image/png' });
const form = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };

(async () => {
  if (process.argv[2] === 'update') {
    await call('PATCH', '', form({ icon: file('extension/icons/icon-128.png') }));
    await call('PATCH', 'eula_policy/', { privacy_policy: { 'en-US': fs.readFileSync(path.join(ROOT, 'PRIVACY.md'), 'utf8') } });
    if (!(await call('GET', '')).previews.length) {
      for (const [i, [name]] of PICTURES.entries()) await call('POST', 'previews/', form({ image: file(`store/screenshots/${name}.png`), position: String(i) }));
      await new Promise((r) => setTimeout(r, 15000)); // (a caption set while Mozilla still processes the picture is lost)
    }
    for (const p of (await call('GET', '')).previews) {
      if (!p.caption && PICTURES[p.position]) await call('PATCH', `previews/${p.id}/`, { caption: { 'en-US': PICTURES[p.position][1] } });
    }
  }
  const a = await call('GET', '');
  const v = await call('GET', 'versions/?filter=all_with_unlisted');
  console.log(JSON.stringify({ url: a.url, name: a.name, authors: a.authors.map((x) => x.name), status: a.status, categories: a.categories, privacy: a.has_privacy_policy, icon: a.icon_url,
    pictures: a.previews.map((p) => p.caption && p.caption['en-US']), versions: v.results.map((x) => `${x.version} ${x.channel} ${x.file.status}`) }, null, 2));
})().catch((e) => { console.error(e.message); process.exit(1); });
