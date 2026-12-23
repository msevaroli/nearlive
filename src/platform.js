// What Live Catch-Up needs from its surroundings: saved settings, styles, a clipboard, menu entries, and the
// page's own JS world (where YouTube's player API lives). Uses the userscript manager's GM_* functions
// (Violentmonkey, Tampermonkey) when they are there, and plain web APIs otherwise (the test harness).

/* global GM_getValue, GM_setValue, GM_addValueChangeListener, GM_registerMenuCommand, GM_addStyle, GM_setClipboard, GM_info, unsafeWindow */
const fnOrNull = (f) => (typeof f === 'function' ? f : null);
// The manager hands these in as variables of the script's scope, so each needs its own typeof check.
const GM = {
  getValue: typeof GM_getValue !== 'undefined' ? fnOrNull(GM_getValue) : null,
  setValue: typeof GM_setValue !== 'undefined' ? fnOrNull(GM_setValue) : null,
  addValueChangeListener: typeof GM_addValueChangeListener !== 'undefined' ? fnOrNull(GM_addValueChangeListener) : null,
  registerMenuCommand: typeof GM_registerMenuCommand !== 'undefined' ? fnOrNull(GM_registerMenuCommand) : null,
  addStyle: typeof GM_addStyle !== 'undefined' ? fnOrNull(GM_addStyle) : null,
  setClipboard: typeof GM_setClipboard !== 'undefined' ? fnOrNull(GM_setClipboard) : null,
};

// The page's window. Same as `window` when the manager injects into the page (the usual case). When it falls
// back to Firefox's content sandbox, unsafeWindow lets us call the methods YouTube puts on #movie_player.
const PAGE = typeof unsafeWindow !== 'undefined' && unsafeWindow ? unsafeWindow : window;

const Platform = (() => {
  const gmStore = !!(GM.getValue && GM.setValue);
  const LS = 'live-catch-up:'; // localStorage prefix when there is no manager storage

  function get(key, def) {
    try {
      if (gmStore) return GM.getValue(key, def);
      const v = localStorage.getItem(LS + key);
      return v == null ? def : JSON.parse(v);
    } catch { return def; }
  }

  function set(key, value) {
    try {
      if (gmStore) GM.setValue(key, value);
      else localStorage.setItem(LS + key, JSON.stringify(value));
    } catch (err) { console.warn('[Live Catch-Up] could not save', key, err); }
  }

  // Calls cb(key, newValue) when another tab (or an embedded player on another site) changes `key`.
  function onRemoteChange(keys, cb) {
    if (gmStore && GM.addValueChangeListener) {
      for (const k of keys) {
        try { GM.addValueChangeListener(k, (name, _old, newValue, remote) => { if (remote) cb(name, newValue); }); } catch {}
      }
      return;
    }
    if (gmStore) return; // a manager without change listeners: other tabs pick changes up on reload
    window.addEventListener('storage', (e) => {
      if (!e.key || !e.key.startsWith(LS)) return;
      const k = e.key.slice(LS.length);
      if (!keys.includes(k)) return;
      try { cb(k, e.newValue == null ? undefined : JSON.parse(e.newValue)); } catch {}
    });
  }

  // Adds a stylesheet. GM_addStyle gets past a strict page CSP.
  function addStyle(css, id) {
    let el = null;
    if (GM.addStyle) { try { el = GM.addStyle(css); } catch {} }
    if (!el || !el.nodeType) {
      el = document.createElement('style');
      el.textContent = css;
      (document.head || document.documentElement).appendChild(el);
    }
    el.id = id;
    return el;
  }

  // GM_setClipboard works without a user-activation check and on http: embeds, so it goes first.
  async function copy(text) {
    if (GM.setClipboard) {
      try { GM.setClipboard(text, 'text'); return true; } catch {}
    }
    try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
  }

  // An entry in the userscript manager's menu (its toolbar icon).
  function menu(label, run) {
    if (GM.registerMenuCommand) { try { GM.registerMenuCommand(label, run); } catch {} }
  }

  let version = '';
  try { if (typeof GM_info !== 'undefined' && GM_info && GM_info.script) version = GM_info.script.version || ''; } catch {}

  return { get, set, onRemoteChange, addStyle, copy, menu, version, manager: gmStore };
})();
