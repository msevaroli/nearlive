// What the rest of the extension needs from the browser: saved settings, the clipboard and the toolbar button.
// The files listed in the manifest share one scope and load in that order: each uses the ones before it.
const Platform = (() => {
  const api = globalThis.browser || globalThis.chrome;
  const manifest = api.runtime.getManifest();
  const area = api.storage.local;

  // What this page wrote in the last moments: storage.onChanged reports a page's own writes too.
  const mine = new Map(); // key -> [{ json, at }, …]
  const ECHO_MS = 3000;
  const recent = (key) => (mine.get(key) || []).filter((w) => Date.now() - w.at < ECHO_MS);

  // Everything saved: Promise<{ key: value, … }>
  const load = () => area.get(null);

  function save(patch) {
    for (const [k, v] of Object.entries(patch)) mine.set(k, [...recent(k), { json: JSON.stringify(v), at: Date.now() }]);
    area.set(patch).catch((err) => console.warn(`[${manifest.name}] could not save`, err));
  }

  // Calls cb(key, newValue) when another tab, or the options page, changes one of `keys`.
  function onRemoteChange(keys, cb) {
    api.storage.onChanged.addListener((changes, name) => {
      if (name !== 'local') return;
      for (const k of keys) {
        if (!(k in changes)) continue;
        const { newValue } = changes[k];
        const list = recent(k);
        const json = JSON.stringify(newValue);
        const i = list.findIndex((w) => w.json === json);
        mine.set(k, i >= 0 ? list.slice(i + 1) : list);
        if (i < 0) cb(k, newValue);
      }
    });
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    // No clipboard API in a player embedded on an http: page: copy a selection instead.
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;opacity:0';
    (document.fullscreenElement || document.body).append(box);
    box.select();
    try { return document.execCommand('copy'); } catch { return false; } finally { box.remove(); }
  }

  // Calls run() when the toolbar button is clicked with this tab in front, and tells background.js it did.
  function onSettings(run) {
    api.runtime.onMessage.addListener((msg, _sender, reply) => { if (msg && msg.type === 'settings') { run(); reply(true); } });
  }

  return { name: manifest.name, version: manifest.version, load, save, onRemoteChange, copy, onSettings };
})();
