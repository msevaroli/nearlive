// The settings, their defaults and limits, and the one place they are read, cleaned up and saved. Every reader
// goes through Settings.values, so a bad stored value can't reach the player.
//
// Schema 3 (version 2.1) replaced the original's switches (on/off + aggressive mode + threshold) with one
// mode and a buffer that learns from the connection; schema 4 (2.2) made the safety buffer a margin for the
// buffer's low point; schema 5 (2.3) added Auto. Installs older than schema 4 start over on the new defaults
// once, since the old values don't map onto the new behaviour.
const SETTINGS_SCHEMA = 5;
const SETTING_DEFS = {
  mode: { def: 'auto', options: ['auto', 'lowest', 'balanced', 'off'] },
  maxRate: { def: 1.5, min: 1.05, max: 4, step: 0.05 },
  jump: { def: true },
  jumpAfter: { def: 60, min: 10, max: 3600, step: 1 },
  autoBuffer: { def: true },
  buffer: { def: 1.5, min: 0.2, max: 30, step: 0.1 },
  showStatus: { def: true },
  showHealth: { def: false },
  showEstimation: { def: false },
  showCurrent: { def: false },
  advancedOpen: { def: false },
};
const SETTING_KEYS = Object.keys(SETTING_DEFS);

const Settings = (() => {
  // Clamps numbers to their range and step, and falls back to the default for anything unusable.
  function clean(key, value) {
    const d = SETTING_DEFS[key];
    if (d.options) return d.options.includes(value) ? value : d.def;
    if (typeof d.def === 'boolean') return typeof value === 'boolean' ? value : d.def;
    const n = Number.parseFloat(value);
    if (!Number.isFinite(n)) return d.def;
    const k = 1 / d.step;
    return Math.round(Math.min(Math.max(n, d.min), d.max) * k) / k;
  }

  const stored = Platform.get('schema', 0);
  if (stored === 4) {
    // 2.2's default was Lowest delay: move it to the new default, Auto. A deliberate Balanced or Off stays.
    if (Platform.get('mode', 'lowest') === 'lowest') Platform.set('mode', 'auto');
    Platform.set('schema', SETTINGS_SCHEMA);
  } else if (stored !== SETTINGS_SCHEMA) {
    for (const k of SETTING_KEYS) Platform.set(k, SETTING_DEFS[k].def);
    Platform.set('schema', SETTINGS_SCHEMA);
  }

  const values = {};
  for (const k of SETTING_KEYS) values[k] = clean(k, Platform.get(k, SETTING_DEFS[k].def));

  const listeners = new Set();
  const emit = (key) => { for (const cb of listeners) { try { cb(key, values); } catch (err) { console.error('[Live Catch-Up]', err); } } };

  function set(key, value) {
    const v = clean(key, value);
    values[key] = v;
    Platform.set(key, v);
    emit(key);
    return v;
  }

  function reset() {
    for (const k of SETTING_KEYS) { values[k] = SETTING_DEFS[k].def; Platform.set(k, values[k]); }
    emit(null);
  }

  // Another YouTube tab changed a setting: take it over here too.
  Platform.onRemoteChange(SETTING_KEYS, (key, v) => { values[key] = clean(key, v); emit(key); });

  return { values, set, reset, clean, onChange: (cb) => listeners.add(cb) };
})();

// What "Lowest delay" learned about the viewer's connection, per kind of stream ('normal', 'low', 'ultra'
// latency): the safety margin and how cautious to be (see Controller). Remembered across pages and tabs.
const Learned = (() => {
  const KEY = 'learnedMargin'; // 2.1 stored a differently-defined 'learnedBuffer'; that one is ignored
  const tidy = (o) => (o && typeof o === 'object' ? o : {});
  let data = tidy(Platform.get(KEY, {}));
  let timer = null;

  // -> { b, k, n, s, bal } or undefined
  function get(cls) { const v = data[cls]; return v && typeof v === 'object' && Number.isFinite(v.b) ? v : undefined; }
  function set(cls, st) {
    const v = { b: Math.round(st.b * 100) / 100, k: st.k, n: st.n, s: st.s || 0, bal: st.bal || 0 };
    const old = data[cls];
    if (old && old.b === v.b && old.k === v.k && old.n === v.n && old.s === v.s && old.bal === v.bal) return;
    data = { ...data, [cls]: v };
    clearTimeout(timer);
    timer = setTimeout(() => Platform.set(KEY, data), 2000); // a burst of changes is saved once
  }
  function reset() { clearTimeout(timer); data = {}; Platform.set(KEY, data); }
  Platform.onRemoteChange([KEY], (_k, v) => { data = tidy(v); });

  // -> { cls: seconds }
  function buffers() {
    const out = {};
    for (const [k, v] of Object.entries(data)) if (v && Number.isFinite(v.b)) out[k] = Math.round(v.b * 10) / 10;
    return out;
  }

  return { get, set, reset, buffers };
})();
