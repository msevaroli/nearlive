// Test stand-in for a userscript manager. make-bundle.js wraps the built userscript in a function together with
// this file, the way a manager hands a script its GM_* functions. Values live in the page's localStorage under
// "gmtest:"; menu entries and clipboard writes are exposed on window.__lcuTest so a test can drive them.
const GM_info = { script: { name: 'Live Catch-Up', version: 'test' } };
const unsafeWindow = window;
const gmKey = (k) => 'gmtest:' + k;
const __lcuTest = (window.__lcuTest = { menu: {}, clipboard: null, sets: 0 });
function GM_getValue(k, d) { const v = localStorage.getItem(gmKey(k)); return v == null ? d : JSON.parse(v); }
function GM_setValue(k, v) { localStorage.setItem(gmKey(k), JSON.stringify(v)); __lcuTest.sets++; }
const gmListeners = {};
function GM_addValueChangeListener(k, f) { (gmListeners[k] = gmListeners[k] || []).push(f); return k; }
window.addEventListener('storage', (e) => {
  if (!e.key || !e.key.startsWith('gmtest:')) return;
  const k = e.key.slice(7);
  const parse = (x) => (x == null ? undefined : JSON.parse(x));
  (gmListeners[k] || []).forEach((f) => f(k, parse(e.oldValue), parse(e.newValue), true));
});
// Lets a test pretend another tab changed a value.
__lcuTest.remoteSet = (k, v) => { const old = GM_getValue(k); localStorage.setItem(gmKey(k), JSON.stringify(v)); (gmListeners[k] || []).forEach((f) => f(k, old, v, true)); };
function GM_registerMenuCommand(label, run) { __lcuTest.menu[label] = run; return label; }
function GM_addStyle(css) {
  const s = document.createElement('style');
  s.textContent = css;
  (document.head || document.documentElement).appendChild(s);
  return s;
}
function GM_setClipboard(text) { __lcuTest.clipboard = text; }
